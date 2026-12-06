import {
  buildGrammarTestKey,
  GRAMMAR_MAX_ACTIVITY_SECONDS,
  type GrammarAnswer,
  type GrammarSectionCompletion,
  gradeGrammarAnswer,
  isGrammarTestKey,
  isGrammarTestPassed,
  resolveGrammarSectionCompletion,
} from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"
import type { GrammarCatalogExercise } from "@repo/grammar-content"

import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { resolveGrammarActivityTime } from "../lib/grammar-activity-time"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarActivity,
  GrammarContentRepository,
  GrammarProgressRepository,
  GrammarSectionProgress,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
} from "../repository"

import { type PendingActivityEvents, recordGrammarPathActivity, recordStreakRescue } from "./learning-activity-service"

type GrammarProgressRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  transactionRunner: TransactionRunner
  userRepository: UserRepository
}

type GrammarSectionCompleteRepo = GrammarProgressRepo & {
  learningPathRepository: LearningPathRepository
}

type GrammarProgressReadRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
}

export type GrammarAnswerView = {
  completion: GrammarSectionCompletion
  exercise: GrammarCatalogExercise
  isCorrect: boolean
}

export type GrammarExerciseProgressView = {
  answerCount: number
  exercise: GrammarCatalogExercise
  firstIsCorrect: boolean
  lastAnswer: GrammarAnswer
  lastIsCorrect: boolean
}

export type GrammarSectionProgressView = {
  completedAt: Date | null
  completion: GrammarSectionCompletion
  exercises: GrammarExerciseProgressView[]
  sectionKey: string
}

export type GrammarTestProgressView = {
  bestCorrectCount: number | null
  chapterKey: string
  completedAt: Date | null
  exerciseCount: number
  isPassed: boolean
  submissionCount: number
}

export type GrammarProgressView = {
  sections: GrammarSectionProgress[]
  tests: GrammarTestProgressView[]
}

/**
 * 答えた直後・完了した直後に開くので、replica の遅れで答えが見えないのを避ける
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const isSameAnswerActivity = (activity: GrammarActivity, sectionKey: string, exerciseKey: string): boolean =>
  activity.kind === "answer" && activity.sectionKey === sectionKey && activity.exerciseKey === exerciseKey

/**
 * 同じ client_activity_id の再送は採点しなおさず、記録した正誤と今の中身の設問を返す（正誤と正しい答え・解説は 1 回目と同じ。completion はその時点の状態）。
 * users の行のロックで同じユーザーの答え・完了を直列にする
 */
export const answerGrammarExercise = async (
  userId: number,
  sectionKey: string,
  input: { activeSeconds: number; answer: GrammarAnswer; clientActivityId: string; exerciseKey: string },
  repo: GrammarProgressRepo,
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<GrammarAnswerView>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const exercise = section.exercises.find((candidate) => candidate.key === input.exerciseKey)
  if (!exercise) return err(notFoundError("Grammar exercise not found"))

  const user = await findUserForStudyDate(userId, repo)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const exerciseKeys = section.exercises.map((candidate) => candidate.key)

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; view: GrammarAnswerView }>> => {
    const buildAnswerView = async (isCorrect: boolean): Promise<GrammarAnswerView> => {
      const answers = await repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, { tx })
      return { completion: resolveGrammarSectionCompletion({ answers, exerciseKeys }), exercise, isCorrect }
    }

    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing) {
      if (!isSameAnswerActivity(existing, sectionKey, input.exerciseKey)) return err(conflictError("Client activity id is already used"))
      return ok({ events: [], view: await buildAnswerView(existing.isCorrect === true) })
    }

    const graded = gradeGrammarAnswer(exercise, input.answer)
    if (graded.kind === "invalid") return err(badRequestError("Answer does not match the exercise"))
    await repo.grammarProgressRepository.insertActivity(
      {
        activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
        answer: input.answer,
        clientActivityId: input.clientActivityId,
        correctCount: null,
        exerciseCount: null,
        exerciseKey: input.exerciseKey,
        isCorrect: graded.isCorrect,
        kind: "answer",
        sectionKey,
        studyDate: today,
        userId,
        createdAt: deps.now,
      },
      tx,
    )
    await repo.grammarProgressRepository.insertProgressIfAbsent({ exerciseCount: exerciseKeys.length, sectionKey, userId }, tx)
    const rescue = await recordStreakRescue(repo, { today, tx, userId })
    return ok({ events: rescue.events, view: await buildAnswerView(graded.isCorrect) })
  })
  if (!outcome.ok) return outcome
  deps.eventTracker.trackAll(outcome.value.events)
  return ok(outcome.value.view)
}

/**
 * 完了済みの節は条件を見ずに活動（学習時間）だけ記録し、isFirstCompletion は false。条件を満たさない初めての完了は何も記録せず 409
 */
export const completeGrammarSection = async (
  userId: number,
  sectionKey: string,
  input: { activeSeconds: number; clientActivityId: string },
  repo: GrammarSectionCompleteRepo,
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<{ isFirstCompletion: boolean }>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const user = await findUserForStudyDate(userId, repo)
  if (!user) return err(unauthorizedError("User not found"))
  const exerciseKeys = section.exercises.map((exercise) => exercise.key)

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; isFirstCompletion: boolean }>> => {
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing) {
      if (existing.kind !== "complete" || existing.sectionKey !== sectionKey) return err(conflictError("Client activity id is already used"))
      const progress = await repo.grammarProgressRepository.findProgress(userId, sectionKey, { tx })
      return ok({ events: [], isFirstCompletion: progress?.completedActivityId === existing.id })
    }

    const [progress, answers, latestCreatedAt] = await Promise.all([
      repo.grammarProgressRepository.findProgress(userId, sectionKey, { tx }),
      repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, { tx }),
      repo.grammarProgressRepository.findLatestActivityCreatedAt(userId, tx),
    ])
    const isAlreadyCompleted = progress !== null && progress.completedAt !== null
    const completion = resolveGrammarSectionCompletion({ answers, exerciseKeys })
    if (!isAlreadyCompleted && !completion.canComplete) return err(conflictError("Grammar section is not ready to complete"))

    const occurredAt = resolveGrammarActivityTime({ latestCreatedAt, now: deps.now })
    const studyDate = formatDateInTimeZone(occurredAt, user.timezone)
    const activity = await repo.grammarProgressRepository.insertActivity(
      {
        activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
        answer: null,
        clientActivityId: input.clientActivityId,
        correctCount: null,
        exerciseCount: null,
        exerciseKey: null,
        isCorrect: null,
        kind: "complete",
        sectionKey,
        studyDate,
        userId,
        createdAt: occurredAt,
      },
      tx,
    )
    const isFirstCompletion = !isAlreadyCompleted && await repo.grammarProgressRepository.markCompleted(
      {
        activityId: activity.id,
        completedAt: occurredAt,
        completedStudyDate: studyDate,
        correctCount: completion.firstCorrectCount,
        exerciseCount: exerciseKeys.length,
        sectionKey,
        userId,
      },
      tx,
    )
    const path = await recordGrammarPathActivity(activity, repo, { tx, userId })
    const rescue = await recordStreakRescue(repo, { today: studyDate, tx, userId })
    return ok({ events: [...path.events, ...rescue.events], isFirstCompletion })
  })
  if (!outcome.ok) return outcome
  deps.eventTracker.trackAll(outcome.value.events)
  return ok({ isFirstCompletion: outcome.value.isFirstCompletion })
}

/**
 * 答えのある設問だけを今の中身の設問の順に返す（答えていない設問の正解を渡さない。中身から消えた設問の答えは返さない）
 */
export const getGrammarSectionProgress = async (
  userId: number,
  sectionKey: string,
  repo: GrammarProgressReadRepo,
): Promise<Result<GrammarSectionProgressView>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const [progress, answers] = await Promise.all([
    repo.grammarProgressRepository.findProgress(userId, sectionKey, PRIMARY_READ),
    repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, PRIMARY_READ),
  ])
  const exercises = section.exercises.flatMap((exercise): GrammarExerciseProgressView[] => {
    const exerciseAnswers = answers.filter((answer) => answer.exerciseKey === exercise.key)
    const first = exerciseAnswers[0]
    const last = exerciseAnswers[exerciseAnswers.length - 1]
    if (!first || !last) return []
    return [{ answerCount: exerciseAnswers.length, exercise, firstIsCorrect: first.isCorrect, lastAnswer: last.answer, lastIsCorrect: last.isCorrect }]
  })
  return ok({
    completedAt: progress?.completedAt ?? null,
    completion: resolveGrammarSectionCompletion({ answers, exerciseKeys: section.exercises.map((exercise) => exercise.key) }),
    exercises,
    sectionKey,
  })
}

/**
 * 今の中身に見える節・章末テストの行だけを返す（下書きで隠れた・消えた節の行は消さずに無視する）
 */
export const getGrammarProgress = async (userId: number, repo: GrammarProgressReadRepo): Promise<Result<GrammarProgressView>> => {
  const [catalog, progressList, testSubmissions] = await Promise.all([
    repo.grammarContentRepository.getCatalog(),
    repo.grammarProgressRepository.findProgressList(userId, PRIMARY_READ),
    repo.grammarProgressRepository.countTestSubmissions(userId, PRIMARY_READ),
  ])
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const visibleSectionKeys = new Set(chapters.flatMap((chapter) => chapter.sections.map((section) => section.key)))
  const chapterKeysByTestKey = new Map(chapters.map((chapter) => [buildGrammarTestKey(chapter.key), chapter.key]))
  const submissionCounts = new Map(testSubmissions.map((row) => [row.sectionKey, row.submissionCount]))

  const sections = progressList.filter((progress) => !isGrammarTestKey(progress.sectionKey) && visibleSectionKeys.has(progress.sectionKey))
  const tests = progressList.flatMap((progress): GrammarTestProgressView[] => {
    const chapterKey = chapterKeysByTestKey.get(progress.sectionKey)
    if (chapterKey === undefined) return []
    return [{
      bestCorrectCount: progress.correctCount,
      chapterKey,
      completedAt: progress.completedAt,
      exerciseCount: progress.exerciseCount,
      isPassed: progress.correctCount !== null && isGrammarTestPassed({ correctCount: progress.correctCount, exerciseCount: progress.exerciseCount }),
      submissionCount: submissionCounts.get(progress.sectionKey) ?? 0,
    }]
  })
  return ok({ sections, tests })
}

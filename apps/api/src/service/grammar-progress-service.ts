import {
  buildGrammarTestKey,
  gradeGrammarAnswer,
  GRAMMAR_MAX_ACTIVITY_SECONDS,
  type GrammarActivity,
  type GrammarAnswer,
  type GrammarCatalogExercise,
  type GrammarSectionCompletion,
  type GrammarSectionProgress,
  isGrammarTestKey,
  isGrammarTestPassed,
  listLockedGrammarChapterKeys,
  resolveGrammarActivityTime,
  resolveGrammarSectionCompletion,
} from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  StreakRescueRepository,
  TransactionRunner,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../repository"

import { type PendingActivityEvents, recordGrammarPathActivity, recordStreakRescue, recordWeeklyMission } from "./learning-activity-service"
import { findCurrentPlan, findLockedGrammarChapterKeys, rejectLockedGrammarChapter } from "./plan-service"

export type GrammarAnswerView = {
  answer: GrammarAnswer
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
  lockedChapterKeys: string[]
  sections: GrammarSectionProgress[]
  tests: GrammarTestProgressView[]
}

/**
 * 答えた直後・完了した直後に開くので、replica の遅れで答えが見えないのを避ける
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 記録済みの活動が、sectionKey の節の exerciseKey の設問への答え（kind が answer）なら true を返す
 */
const isSameAnswerActivity = (activity: GrammarActivity, sectionKey: string, exerciseKey: string): boolean =>
  activity.kind === "answer" && activity.sectionKey === sectionKey && activity.exerciseKey === exerciseKey

/**
 * 活動に記録した設問 1 問への答えを返す。答えが無い・章末テストの答え（items）なら null
 */
const findRecordedExerciseAnswer = (activity: GrammarActivity): GrammarAnswer | null =>
  activity.answer === null || "items" in activity.answer ? null : activity.answer

/**
 * 文法の節の設問への答えを採点して答えの活動として記録し、正誤・設問・節を完了できるか（completion）を返す。節の進み具合の行が無ければ作り、連続学習日数の救済を処理して、コミットの後にイベントを送る。
 * 同じ client_activity_id の再送は採点しなおさず、記録した正誤と今の中身の設問を返す（答え・正誤と正しい答え・解説は 1 回目と同じ。completion はその時点の状態）。
 * 今のプランでは鍵のかかる章の節なら何も記録せず、plan_limit_reached を送って 403（details[0].code が grammar_chapter_locked）。再送は鍵のかかる章でも記録した結果を返す。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const answerGrammarExercise = async (
  input: { activeSeconds: number; answer: GrammarAnswer; clientActivityId: string; exerciseKey: string; sectionKey: string; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    transactionRunner: TransactionRunner
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { eventTracker: EventTracker; now: Date; promoProUntil: Date | null },
): Promise<Result<GrammarAnswerView>> => {
  const { sectionKey, userId } = input
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const exercise = section.exercises.find((candidate) => candidate.key === input.exerciseKey)
  if (!exercise) return err(notFoundError("Grammar exercise not found"))

  const user = await findUserForStudyDate(userId, { userRepository: repo.userRepository })
  if (!user) return err(unauthorizedError("User not found"))
  const lockedChapterKeys = await findLockedGrammarChapterKeys(
    { userId },
    { grammarContentRepository: repo.grammarContentRepository, userSubscriptionRepository: repo.userSubscriptionRepository },
    { now: deps.now, promoProUntil: deps.promoProUntil },
  )
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const exerciseKeys = section.exercises.map((candidate) => candidate.key)

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; view: GrammarAnswerView } | "chapter_locked">> => {
    /**
     * 節の答えを tx で読み直して節を完了できるかを求め、答え・isCorrect・設問と合わせて返す
     */
    const buildAnswerView = async ({ answer, isCorrect }: Pick<GrammarAnswerView, "answer" | "isCorrect">): Promise<GrammarAnswerView> => {
      const answers = await repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, { tx })
      return { answer, completion: resolveGrammarSectionCompletion({ answers, exerciseKeys }), exercise, isCorrect }
    }

    /**
     * users の行のロックで、同じユーザーの答え・完了を直列にする
     */
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing) {
      if (!isSameAnswerActivity(existing, sectionKey, input.exerciseKey)) return err(conflictError("Client activity id is already used"))
      return ok({ events: [], view: await buildAnswerView({ answer: findRecordedExerciseAnswer(existing) ?? input.answer, isCorrect: existing.isCorrect === true }) })
    }
    /**
     * 鍵は再送を返した後に見る。Pro の間に記録して応答を受け取れず、Free に戻ってから送り直した要求にも、記録した結果を返すため
     */
    if (lockedChapterKeys.has(section.chapterKey)) return ok("chapter_locked")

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
    const streakRescue = await recordStreakRescue(
      { today, tx, userId },
      {
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userRepository: repo.userRepository,
      },
    )
    return ok({ events: streakRescue.events, view: await buildAnswerView({ answer: input.answer, isCorrect: graded.isCorrect }) })
  })
  if (!outcome.ok) return outcome
  if (outcome.value === "chapter_locked") {
    return rejectLockedGrammarChapter({ chapterKey: section.chapterKey, userId }, { eventTracker: deps.eventTracker })
  }
  deps.eventTracker.trackAll(outcome.value.events)
  return ok(outcome.value.view)
}

/**
 * 文法の節を完了し、完了の活動を記録して、初めての完了なら節の進み具合を完了にする。学習パスのマスを埋め、連続学習日数の救済と週のミッションを処理して、コミットの後にイベントを送り、初めての完了かを返す。
 * 完了済みの節は条件を見ずに活動（学習時間）だけ記録し、isFirstCompletion は false。条件を満たさない初めての完了は何も記録せず 409。同じ client_activity_id の再送は記録せず、その活動で初めて完了したかを返す。
 * 今のプランでは鍵のかかる章の節なら何も記録せず、plan_limit_reached を送って 403（details[0].code が grammar_chapter_locked）。再送は鍵のかかる章でも記録した結果を返す。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const completeGrammarSection = async (
  input: { activeSeconds: number; clientActivityId: string; sectionKey: string; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningPathRepository: LearningPathRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    transactionRunner: TransactionRunner
    userGoalRepository: UserGoalRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { eventTracker: EventTracker; now: Date; promoProUntil: Date | null },
): Promise<Result<{ isFirstCompletion: boolean }>> => {
  const { sectionKey, userId } = input
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const user = await findUserForStudyDate(userId, { userRepository: repo.userRepository })
  if (!user) return err(unauthorizedError("User not found"))
  const lockedChapterKeys = await findLockedGrammarChapterKeys(
    { userId },
    { grammarContentRepository: repo.grammarContentRepository, userSubscriptionRepository: repo.userSubscriptionRepository },
    { now: deps.now, promoProUntil: deps.promoProUntil },
  )
  const exerciseKeys = section.exercises.map((exercise) => exercise.key)

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; isFirstCompletion: boolean } | "chapter_locked">> => {
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing) {
      if (existing.kind !== "complete" || existing.sectionKey !== sectionKey) return err(conflictError("Client activity id is already used"))
      const progress = await repo.grammarProgressRepository.findProgress(userId, sectionKey, { tx })
      return ok({ events: [], isFirstCompletion: progress?.completedActivityId === existing.id })
    }
    if (lockedChapterKeys.has(section.chapterKey)) return ok("chapter_locked")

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
    const pathActivity = await recordGrammarPathActivity(
      { activity, lockedUnitKeys: lockedChapterKeys, tx, userId },
      {
        grammarContentRepository: repo.grammarContentRepository,
        grammarProgressRepository: repo.grammarProgressRepository,
        learningPathRepository: repo.learningPathRepository,
      },
    )
    const streakRescue = await recordStreakRescue(
      { today: studyDate, tx, userId },
      {
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userRepository: repo.userRepository,
      },
    )
    const weeklyMission = await recordWeeklyMission(
      {
        activity: { clientActivityId: input.clientActivityId, kind: "grammar_section_completion" },
        now: occurredAt,
        today: studyDate,
        tx,
        userId,
      },
      {
        grammarContentRepository: repo.grammarContentRepository,
        grammarProgressRepository: repo.grammarProgressRepository,
        learningRecordRepository: repo.learningRecordRepository,
        streakRescueRepository: repo.streakRescueRepository,
        userGoalRepository: repo.userGoalRepository,
        userRepository: repo.userRepository,
        userSubscriptionRepository: repo.userSubscriptionRepository,
        weeklyMissionRepository: repo.weeklyMissionRepository,
      },
      { promoProUntil: deps.promoProUntil },
    )
    return ok({ events: [...pathActivity.events, ...streakRescue.events, ...weeklyMission.events], isFirstCompletion })
  })
  if (!outcome.ok) return outcome
  if (outcome.value === "chapter_locked") {
    return rejectLockedGrammarChapter({ chapterKey: section.chapterKey, userId }, { eventTracker: deps.eventTracker })
  }
  deps.eventTracker.trackAll(outcome.value.events)
  return ok({ isFirstCompletion: outcome.value.isFirstCompletion })
}

/**
 * 文法の節のユーザーの進み具合（完了した日時・節を完了できるか・設問ごとの答えた回数と最初と最後の答え）を返す。
 * 答えのある設問だけを今の中身の設問の順に返し、中身から消えた設問の答えは返さない
 */
export const getGrammarSectionProgress = async (
  input: { sectionKey: string; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; grammarProgressRepository: GrammarProgressRepository },
): Promise<Result<GrammarSectionProgressView>> => {
  const { sectionKey, userId } = input
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const [progress, answers] = await Promise.all([
    repo.grammarProgressRepository.findProgress(userId, sectionKey, PRIMARY_READ),
    repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, PRIMARY_READ),
  ])
  const exercises = section.exercises.flatMap((exercise): GrammarExerciseProgressView[] => {
    const exerciseAnswers = answers.filter((answer) => answer.exerciseKey === exercise.key)
    const firstAnswer = exerciseAnswers[0]
    const lastAnswer = exerciseAnswers[exerciseAnswers.length - 1]
    /**
     * 答えていない設問の正解を渡さない
     */
    if (!firstAnswer || !lastAnswer) return []
    return [{ answerCount: exerciseAnswers.length, exercise, firstIsCorrect: firstAnswer.isCorrect, lastAnswer: lastAnswer.answer, lastIsCorrect: lastAnswer.isCorrect }]
  })
  return ok({
    completedAt: progress?.completedAt ?? null,
    completion: resolveGrammarSectionCompletion({ answers, exerciseKeys: section.exercises.map((exercise) => exercise.key) }),
    exercises,
    sectionKey,
  })
}

/**
 * ユーザーの文法の進み具合を、節ごとの行と、章末テストごとの結果（最高点・合格したか・採点の回数）に分けて返し、今のプランでは確認問題と章末テストに鍵のかかる章のキーを目次の順に添える。
 * 今の中身に見える節・章末テストの行だけを返し、下書きで隠れた・消えた節の行は消さずに無視する。プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const getGrammarProgress = async (
  userId: number,
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<GrammarProgressView>> => {
  const [catalog, progressList, testSubmissionCounts, plan] = await Promise.all([
    repo.grammarContentRepository.getCatalog(),
    repo.grammarProgressRepository.findProgressList(userId, PRIMARY_READ),
    repo.grammarProgressRepository.countTestSubmissions(userId, PRIMARY_READ),
    findCurrentPlan({ userId }, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
  ])
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const visibleSectionKeys = new Set(chapters.flatMap((chapter) => chapter.sections.map((section) => section.key)))
  const chapterKeysByTestKey = new Map(chapters.map((chapter) => [buildGrammarTestKey(chapter.key), chapter.key]))
  const submissionCountByTestKey = new Map(testSubmissionCounts.map((row) => [row.sectionKey, row.submissionCount]))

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
      submissionCount: submissionCountByTestKey.get(progress.sectionKey) ?? 0,
    }]
  })
  return ok({ lockedChapterKeys: [...listLockedGrammarChapterKeys(catalog, plan)], sections, tests })
}

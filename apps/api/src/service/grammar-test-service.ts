import {
  GRAMMAR_MAX_ACTIVITY_SECONDS,
  type GrammarActivity,
  type GrammarAnswer,
  type GrammarCatalogTest,
  type GrammarTestSubmissionSummary,
  isGrammarTestPassed,
} from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { findUserForStudyDate } from "../lib/find-user-for-study-date"
import { resolveGrammarActivityTime } from "../lib/grammar-activity-time"
import {
  attachGrammarTestExercises,
  convertActivityToTestSubmission,
  findBestGrammarTestSubmission,
  type GrammarTestResultItem,
  gradeGrammarTestAnswers,
} from "../lib/grammar-test"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarContentRepository,
  GrammarProgressRepository,
  GrammarTestSubmission,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
} from "../repository"

import { type PendingActivityEvents, recordGrammarPathActivity, recordStreakRescue } from "./learning-activity-service"

export type GrammarTestSubmissionView = Pick<GrammarTestSubmissionSummary, "correctCount" | "isFirstSubmission"> & {
  bestCorrectCount: number
  exerciseCount: number
  isBestPassed: boolean
  isPassed: boolean
  items: GrammarTestResultItem[]
}

export type GrammarTestDetailView = {
  bestCorrectCount: number | null
  chapterKey: string
  exerciseCount: number
  isPassed: boolean
  lastSubmission: { correctCount: number; exerciseCount: number; isPassed: boolean; items: GrammarTestResultItem[]; submittedAt: Date } | null
  submissionCount: number
}

type GrammarTestReadRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
}

type GrammarTestSubmitRepo = GrammarTestReadRepo & {
  learningPathRepository: LearningPathRepository
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  transactionRunner: TransactionRunner
  userRepository: UserRepository
}

/**
 * 採点した直後に web が章末テストの画面を描き直すので、replica の遅れで「未受験」に見えないようにする
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const isSameTestActivity = (activity: GrammarActivity, sectionKey: string): boolean =>
  activity.kind === "test" && activity.sectionKey === sectionKey

/**
 * submissions は target を含むこの章の採点を id の順に
 */
const buildSubmissionView = (
  test: GrammarCatalogTest,
  submissions: readonly GrammarTestSubmission[],
  target: GrammarTestSubmission,
): GrammarTestSubmissionView => {
  const best = findBestGrammarTestSubmission(submissions) ?? target
  return {
    bestCorrectCount: best.correctCount,
    correctCount: target.correctCount,
    exerciseCount: target.exerciseCount,
    isBestPassed: isGrammarTestPassed({ correctCount: best.correctCount, exerciseCount: best.exerciseCount }),
    isFirstSubmission: submissions[0]?.id === target.id,
    isPassed: isGrammarTestPassed({ correctCount: target.correctCount, exerciseCount: target.exerciseCount }),
    items: attachGrammarTestExercises(test, target.answerItems),
  }
}

/**
 * 同じ要求の再送は、記録した答え・正誤・正答数と、その採点までの最高点から結果を作る（答えの検査より前に探すので、中身が更新されて答えが無効になっても 400 にならない）。
 * 正しい答え・解説は今の中身から出す。users の行のロックで同じユーザーの答え・完了・採点を直列にし、採点の行と最高点を同じトランザクションで書く
 */
export const submitGrammarTest = async (
  userId: number,
  input: {
    activeSeconds: number
    answers: { answer: GrammarAnswer; exerciseKey: string }[]
    chapterKey: string
    clientActivityId: string
  },
  repo: GrammarTestSubmitRepo,
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<GrammarTestSubmissionView>> => {
  const user = await findUserForStudyDate(userId, repo)
  if (!user) return err(unauthorizedError("User not found"))
  const test = await repo.grammarContentRepository.findTest(input.chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; view: GrammarTestSubmissionView }>> => {
    const isLocked = await repo.userRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const [submissions, existing, latestCreatedAt] = await Promise.all([
      repo.grammarProgressRepository.findTestSubmissions(userId, test.key, { tx }),
      repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx),
      repo.grammarProgressRepository.findLatestActivityCreatedAt(userId, tx),
    ])
    if (existing) {
      if (!isSameTestActivity(existing, test.key)) return err(conflictError("Client activity id is already used"))
      return ok({
        events: [],
        view: buildSubmissionView(test, submissions.filter((submission) => submission.id <= existing.id), convertActivityToTestSubmission(existing)),
      })
    }

    const graded = gradeGrammarTestAnswers(test, input.answers)
    if (graded.details.length > 0) return err(badRequestError("Invalid grammar test answers", graded.details))

    const occurredAt = resolveGrammarActivityTime({ latestCreatedAt, now: deps.now })
    const studyDate = formatDateInTimeZone(occurredAt, user.timezone)
    const activity = await repo.grammarProgressRepository.insertActivity(
      {
        activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
        answer: { items: graded.items },
        clientActivityId: input.clientActivityId,
        correctCount: graded.items.filter((item) => item.isCorrect).length,
        exerciseCount: test.exercises.length,
        exerciseKey: null,
        isCorrect: null,
        kind: "test",
        sectionKey: test.key,
        studyDate,
        userId,
        createdAt: occurredAt,
      },
      tx,
    )
    const inserted = convertActivityToTestSubmission(activity)
    const allSubmissions = [...submissions, inserted]
    const best = findBestGrammarTestSubmission(allSubmissions) ?? inserted
    await repo.grammarProgressRepository.saveTestProgress(
      {
        activityId: inserted.id,
        bestCorrectCount: best.correctCount,
        bestExerciseCount: best.exerciseCount,
        completedAt: occurredAt,
        sectionKey: test.key,
        studyDate,
        userId,
      },
      tx,
    )
    const path = await recordGrammarPathActivity(activity, repo, { tx, userId })
    const rescue = await recordStreakRescue(repo, { today: studyDate, tx, userId })
    return ok({ events: [...path.events, ...rescue.events], view: buildSubmissionView(test, allSubmissions, inserted) })
  })
  if (!outcome.ok) return outcome
  deps.eventTracker.trackAll(outcome.value.events)
  return ok(outcome.value.view)
}

/**
 * isPassed は最高点で決める。採点が無ければ bestCorrectCount は null、exerciseCount は今の章末テストの問題の数
 */
export const getGrammarTestProgress = async (
  userId: number,
  chapterKey: string,
  repo: GrammarTestReadRepo,
): Promise<Result<GrammarTestDetailView>> => {
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))

  const submissions = await repo.grammarProgressRepository.findTestSubmissions(userId, test.key, PRIMARY_READ)
  const last = submissions[submissions.length - 1]
  const best = findBestGrammarTestSubmission(submissions)
  if (!last || !best) {
    return ok({ bestCorrectCount: null, chapterKey, exerciseCount: test.exercises.length, isPassed: false, lastSubmission: null, submissionCount: 0 })
  }
  return ok({
    bestCorrectCount: best.correctCount,
    chapterKey,
    exerciseCount: best.exerciseCount,
    isPassed: isGrammarTestPassed({ correctCount: best.correctCount, exerciseCount: best.exerciseCount }),
    lastSubmission: {
      correctCount: last.correctCount,
      exerciseCount: last.exerciseCount,
      isPassed: isGrammarTestPassed({ correctCount: last.correctCount, exerciseCount: last.exerciseCount }),
      items: attachGrammarTestExercises(test, last.answerItems),
      submittedAt: last.createdAt,
    },
    submissionCount: submissions.length,
  })
}

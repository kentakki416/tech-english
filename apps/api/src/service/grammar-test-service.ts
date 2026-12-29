import {
  GRAMMAR_MAX_ACTIVITY_SECONDS,
  type GrammarActivity,
  type GrammarAnswer,
  type GrammarCatalogTest,
  type GrammarTestSubmissionSummary,
  isGrammarTestPassed,
  resolveGrammarActivityTime,
} from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { findUserForStudyDate } from "../lib/find-user-for-study-date"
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
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../repository"

import { type PendingActivityEvents, recordGrammarPathActivity, recordStreakRescue, recordWeeklyMission } from "./learning-activity-service"
import { findLockedGrammarChapterKeys, rejectLockedGrammarChapter } from "./plan-service"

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

/**
 * 採点した直後に web が章末テストの画面を描き直すので、replica の遅れで「未受験」に見えないようにする
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 記録済みの活動が、sectionKey の章末テストの採点（kind が test）なら true を返す
 */
const isSameTestActivity = (activity: GrammarActivity, sectionKey: string): boolean =>
  activity.kind === "test" && activity.sectionKey === sectionKey

/**
 * 章末テストの 1 回の採点（target）の結果を、正答数・合格したか・設問ごとの正誤と、この章の採点（submissions。target を含み id の順）の最高点・最高点で合格したか・初めての採点かにまとめる
 */
const buildSubmissionView = (
  test: GrammarCatalogTest,
  submissions: readonly GrammarTestSubmission[],
  target: GrammarTestSubmission,
): GrammarTestSubmissionView => {
  const bestSubmission = findBestGrammarTestSubmission(submissions) ?? target
  return {
    bestCorrectCount: bestSubmission.correctCount,
    correctCount: target.correctCount,
    exerciseCount: target.exerciseCount,
    isBestPassed: isGrammarTestPassed({ correctCount: bestSubmission.correctCount, exerciseCount: bestSubmission.exerciseCount }),
    isFirstSubmission: submissions[0]?.id === target.id,
    isPassed: isGrammarTestPassed({ correctCount: target.correctCount, exerciseCount: target.exerciseCount }),
    items: attachGrammarTestExercises(test, target.answerItems),
  }
}

/**
 * 文法の章末テストの答えを採点して、採点の活動と章末テストの最高点を記録し、正答数・最高点・合格したか・設問ごとの正誤を返す。学習パスのマスを埋め、連続学習日数の救済と週のミッションを処理して、コミットの後にイベントを送る。
 * 同じ要求の再送は記録せず、記録した答え・正誤・正答数と、その採点までの最高点から結果を作る（答えの検査より前に探すので、中身が更新されて答えが無効になっても 400 にならない）。正しい答え・解説は今の中身から出す。
 * 今のプランでは鍵のかかる章なら何も記録せず、plan_limit_reached を送って 403（details[0].code が grammar_chapter_locked）。再送は鍵のかかる章でも記録した結果を返す。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const submitGrammarTest = async (
  input: {
    activeSeconds: number
    answers: { answer: GrammarAnswer; exerciseKey: string }[]
    chapterKey: string
    clientActivityId: string
    userId: number
  },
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
): Promise<Result<GrammarTestSubmissionView>> => {
  const { userId } = input
  const user = await findUserForStudyDate(userId, { userRepository: repo.userRepository })
  if (!user) return err(unauthorizedError("User not found"))
  const test = await repo.grammarContentRepository.findTest(input.chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))
  const lockedChapterKeys = await findLockedGrammarChapterKeys(
    { userId },
    { grammarContentRepository: repo.grammarContentRepository, userSubscriptionRepository: repo.userSubscriptionRepository },
    { now: deps.now, promoProUntil: deps.promoProUntil },
  )

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<{ events: PendingActivityEvents; view: GrammarTestSubmissionView } | "chapter_locked">> => {
    /**
     * users の行のロックで、同じユーザーの答え・完了・採点を直列にする
     */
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
    if (lockedChapterKeys.has(test.chapterKey)) return ok("chapter_locked")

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
    const insertedSubmission = convertActivityToTestSubmission(activity)
    const allSubmissions = [...submissions, insertedSubmission]
    const bestSubmission = findBestGrammarTestSubmission(allSubmissions) ?? insertedSubmission
    await repo.grammarProgressRepository.saveTestProgress(
      {
        activityId: insertedSubmission.id,
        bestCorrectCount: bestSubmission.correctCount,
        bestExerciseCount: bestSubmission.exerciseCount,
        completedAt: occurredAt,
        sectionKey: test.key,
        studyDate,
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
        activity: { clientActivityId: input.clientActivityId, kind: "grammar_test_submission" },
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
    return ok({
      events: [...pathActivity.events, ...streakRescue.events, ...weeklyMission.events],
      view: buildSubmissionView(test, allSubmissions, insertedSubmission),
    })
  })
  if (!outcome.ok) return outcome
  if (outcome.value === "chapter_locked") {
    return rejectLockedGrammarChapter({ chapterKey: test.chapterKey, userId }, { eventTracker: deps.eventTracker })
  }
  deps.eventTracker.trackAll(outcome.value.events)
  return ok(outcome.value.view)
}

/**
 * 章末テストのユーザーの結果（最高点・合格したか・最後の採点の設問ごとの正誤・採点の回数）を返す。
 * isPassed は最高点で決める。採点が無ければ bestCorrectCount は null、exerciseCount は今の章末テストの問題の数
 */
export const getGrammarTestProgress = async (
  input: { chapterKey: string; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; grammarProgressRepository: GrammarProgressRepository },
): Promise<Result<GrammarTestDetailView>> => {
  const { chapterKey } = input
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))

  const submissions = await repo.grammarProgressRepository.findTestSubmissions(input.userId, test.key, PRIMARY_READ)
  const lastSubmission = submissions[submissions.length - 1]
  const bestSubmission = findBestGrammarTestSubmission(submissions)
  if (!lastSubmission || !bestSubmission) {
    return ok({ bestCorrectCount: null, chapterKey, exerciseCount: test.exercises.length, isPassed: false, lastSubmission: null, submissionCount: 0 })
  }
  return ok({
    bestCorrectCount: bestSubmission.correctCount,
    chapterKey,
    exerciseCount: bestSubmission.exerciseCount,
    isPassed: isGrammarTestPassed({ correctCount: bestSubmission.correctCount, exerciseCount: bestSubmission.exerciseCount }),
    lastSubmission: {
      correctCount: lastSubmission.correctCount,
      exerciseCount: lastSubmission.exerciseCount,
      isPassed: isGrammarTestPassed({ correctCount: lastSubmission.correctCount, exerciseCount: lastSubmission.exerciseCount }),
      items: attachGrammarTestExercises(test, lastSubmission.answerItems),
      submittedAt: lastSubmission.createdAt,
    },
    submissionCount: submissions.length,
  })
}

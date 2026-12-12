import {
  forecastPathCompletion,
  listCompletedUnits,
  listLockedGrammarChapterKeys,
  listRecentWeeks,
  PASSAGE_DIFFICULTIES,
  type PassageDifficulty,
  type PathForecast,
  type PathReach,
  type StudySchedule,
  summarizeGrammarChapterCompletion,
  summarizePathReach,
  summarizeWeeklyXp,
  type User,
  type UserGoal,
  type WeeklyXp,
} from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import { buildLearningPathUnits, resolveLearningPathProgress } from "../lib/learning-path"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  ReadingDifficultySummary,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
} from "../repository"

import { type Accuracy, calculateAccuracy } from "./learning-record-service"
import { findCurrentPlan } from "./plan-service"

/**
 * XP の推移に並べる週の数（今週を含む）
 */
const XP_TREND_WEEK_COUNT = 12

export type ReadingMastery = Accuracy & { passageCount: number }

/**
 * byDifficulty は PASSAGE_DIFFICULTIES の順に全部の難易度（解いていない難易度も 0）
 */
export type ReadingMasteryView = ReadingMastery & { byDifficulty: (ReadingMastery & { difficulty: PassageDifficulty })[] }

/**
 * 予定が無ければ null
 */
export type PathForecastView = (PathForecast & Pick<StudySchedule, "dailyMinutes"> & Pick<UserGoal, "targetDate">) | null

export type LearningProgress = {
  forecast: PathForecastView
  mastery: {
    grammar: { chapterCount: number; completedChapterCount: number }
    path: PathReach
    reading: ReadingMasteryView
    vocabulary: { masteredCount: number }
  }
  today: string
  /**
   * 今週で終わる直近の週を古い順に
   */
  xpWeeks: WeeklyXp[]
}

type LearningProgressRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  learningRecordRepository: LearningRecordRepository
  userGoalRepository: UserGoalRepository
  userRepository: UserRepository
  userSubscriptionRepository: UserSubscriptionRepository
  vocabularyRepository: VocabularyRepository
}

/**
 * ユーザーを引いて返す。無ければ 401
 */
const findUser = async (userId: number, repo: { userRepository: UserRepository }): Promise<Result<User>> => {
  const user = await repo.userRepository.findById(userId)
  /**
   * 「今日」を求めるのにタイムゾーンが要るため、削除済みユーザーの access token は 401 にする
   */
  if (!user) return err(unauthorizedError("User not found"))
  return ok(user)
}

/**
 * 難易度ごとの読解の数を、全部の難易度の合計と、難易度ごと（PASSAGE_DIFFICULTIES の順。挑戦の無い難易度は 0）の解いた問題の数と正答率にまとめる。
 * 難易度の無い問題は合計にだけ入れる
 */
const summarizeReadingMastery = (summaries: readonly ReadingDifficultySummary[]): ReadingMasteryView => {
  const total = summaries.reduce(
    (sum, summary) => ({
      correctCount: sum.correctCount + summary.correctCount,
      passageCount: sum.passageCount + summary.passageCount,
      questionCount: sum.questionCount + summary.questionCount,
    }),
    { correctCount: 0, passageCount: 0, questionCount: 0 },
  )
  return {
    ...calculateAccuracy(total),
    byDifficulty: PASSAGE_DIFFICULTIES.map((difficulty) => {
      const summary = summaries.find((candidate) => candidate.difficulty === difficulty)
      const count = { correctCount: summary?.correctCount ?? 0, questionCount: summary?.questionCount ?? 0 }
      return { ...calculateAccuracy(count), difficulty, passageCount: summary?.passageCount ?? 0 }
    }),
    passageCount: total.passageCount,
  }
}

/**
 * 進捗の頁の、直近 12 週の週ごとの XP・4 機能の到達度（読解・単語・文法・学習パス）・学習パスの見通しを返す。ユーザーが無ければ 401。
 * 「今日」と週はリクエスト時点の users.timezone で決める。学習パスの鍵と見通しの止まる所は、契約と全員 Pro の期間の終わり（promoProUntil。無ければ null）から決めた今のプランで決める
 */
export const getLearningProgress = async (
  userId: number,
  repo: LearningProgressRepo,
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<LearningProgress>> => {
  const userResult = await findUser(userId, repo)
  if (!userResult.ok) return userResult
  const user = userResult.value

  const today = formatDateInTimeZone(deps.now, user.timezone)
  const weeks = listRecentWeeks(today, XP_TREND_WEEK_COUNT)
  const [dailyXpActivityCounts, readingSummaries, vocabularyCounts, grammarProgressList, pathCompletions, catalog, goal, plan] = await Promise.all([
    repo.learningRecordRepository.countXpActivitiesByDate(userId, { from: weeks[0].start, to: weeks[weeks.length - 1].end }),
    repo.learningRecordRepository.summarizeReadingByDifficulty(userId),
    repo.vocabularyRepository.summarize(userId, today),
    repo.grammarProgressRepository.findProgressList(userId),
    repo.learningRecordRepository.findPathCompletions(userId),
    repo.grammarContentRepository.getCatalog(),
    repo.userGoalRepository.findByUserId(userId),
    findCurrentPlan(userId, repo, deps),
  ])
  const pathProgress = resolveLearningPathProgress({
    completions: pathCompletions,
    /**
     * ユニットのキーは文法の章のキー
     */
    lockedUnitKeys: listLockedGrammarChapterKeys(catalog, plan),
    units: buildLearningPathUnits(catalog),
  })
  /**
   * ユニットを終えた日は、最後のマスが埋まった時刻の users.timezone での日付（stats の今週の XP と同じ）
   */
  const unitCompletionDates = listCompletedUnits({ progress: pathProgress })
    .flatMap((unit) => (unit.completedAt === null ? [] : [formatDateInTimeZone(unit.completedAt, user.timezone)]))

  return ok({
    forecast: goal?.studySchedule
      ? {
        ...forecastPathCompletion({ progress: pathProgress, schedule: goal.studySchedule, targetDate: goal.targetDate, today }),
        dailyMinutes: goal.studySchedule.dailyMinutes,
        targetDate: goal.targetDate,
      }
      : null,
    mastery: {
      grammar: summarizeGrammarChapterCompletion(catalog, grammarProgressList),
      path: summarizePathReach(pathProgress),
      reading: summarizeReadingMastery(readingSummaries),
      vocabulary: { masteredCount: vocabularyCounts.masteredCount },
    },
    today,
    xpWeeks: summarizeWeeklyXp({ activityCounts: dailyXpActivityCounts, unitCompletionDates, weeks }),
  })
}

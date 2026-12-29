import {
  forecastPathCompletion,
  listCompletedUnits,
  listLockedGrammarChapterKeys,
  listRecentWeeks,
  type PathForecast,
  type PathReach,
  type ReadingMasterySummary,
  type StudySchedule,
  summarizeGrammarChapterCompletion,
  summarizePathReach,
  summarizeReadingMastery,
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
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
} from "../repository"

import { findCurrentPlan } from "./plan-service"

/**
 * XP の推移に並べる週の数（今週を含む）
 */
const XP_TREND_WEEK_COUNT = 12

/**
 * 予定が無ければ null
 */
export type PathForecastView = (PathForecast & Pick<StudySchedule, "dailyMinutes"> & Pick<UserGoal, "targetDate">) | null

export type LearningProgress = {
  forecast: PathForecastView
  mastery: {
    grammar: { chapterCount: number; completedChapterCount: number }
    path: PathReach
    reading: ReadingMasterySummary
    vocabulary: { masteredCount: number }
  }
  today: string
  /**
   * 今週で終わる直近の週を古い順に
   */
  xpWeeks: WeeklyXp[]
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
 * 進捗の頁の、直近 12 週の週ごとの XP・4 機能の到達度（読解・単語・文法・学習パス）・学習パスの見通しを返す。ユーザーが無ければ 401。
 * 「今日」と週はリクエスト時点の users.timezone で決める。学習パスの鍵と見通しの止まる所は、契約と全員 Pro の期間の終わり（promoProUntil。無ければ null）から決めた今のプランで決める
 */
export const getLearningProgress = async (
  userId: number,
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    userGoalRepository: UserGoalRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    vocabularyRepository: VocabularyRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<LearningProgress>> => {
  const userResult = await findUser(userId, { userRepository: repo.userRepository })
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
    findCurrentPlan({ userId }, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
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

import {
  buildDetailedAnalyticsSample,
  type DetailedAnalytics,
  findWeakestTag,
  getEntitlements,
  listRecentWeeks,
  listTagAccuracy,
  summarizeWeeklyReadingSpeed,
} from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { LearningRecordRepository, UserRepository, UserSubscriptionRepository } from "../repository"

import { findCurrentPlan } from "./plan-service"

/**
 * 読む速さの推移に並べる週の数（今週を含む。XP の推移と同じ）
 */
const READING_SPEED_WEEK_COUNT = 12

/**
 * 技術タグ別の正答率に出すタグの数
 */
const TAG_ACCURACY_LIMIT = 8

/**
 * 間違えたままの設問の一覧に出す数
 */
const MISSED_QUESTION_LIMIT = 10

export type DetailedAnalyticsView = DetailedAnalytics & { canSeeDetailedAnalytics: boolean }

/**
 * 進捗の詳しい分析（技術タグ別の正答率・直近 12 週の読む速さ・間違えたままの設問）を返す。ユーザーが無ければ 401。
 * 今のプラン（契約と全員 Pro の期間の終わり〈promoProUntil。無ければ null〉から決める）で詳しい分析を見られなければ、本人の記録を読まずに決まった見本を返す。
 * 「今日」と週はリクエスト時点の users.timezone で決める
 */
export const getDetailedAnalytics = async (
  userId: number,
  repo: {
    learningRecordRepository: LearningRecordRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<DetailedAnalyticsView>> => {
  const [user, plan] = await Promise.all([
    repo.userRepository.findById(userId),
    findCurrentPlan({ userId }, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
  ])
  /**
   * 「今日」を求めるのにタイムゾーンが要るため、削除済みユーザーの access token は 401 にする
   */
  if (!user) return err(unauthorizedError("User not found"))

  const today = formatDateInTimeZone(deps.now, user.timezone)
  const weeks = listRecentWeeks(today, READING_SPEED_WEEK_COUNT)
  const { canSeeDetailedAnalytics } = getEntitlements(plan)
  if (!canSeeDetailedAnalytics) return ok({ ...buildDetailedAnalyticsSample({ today, weeks }), canSeeDetailedAnalytics })

  const [tagAccuracyCounts, readingSpeedAttempts, missedQuestions] = await Promise.all([
    repo.learningRecordRepository.summarizeAccuracyByTag(userId),
    repo.learningRecordRepository.findFirstReadingSpeedAttempts(userId, { from: weeks[0].start, to: weeks[weeks.length - 1].end }),
    repo.learningRecordRepository.findMissedQuestions(userId, MISSED_QUESTION_LIMIT),
  ])
  const tagAccuracy = listTagAccuracy(tagAccuracyCounts, TAG_ACCURACY_LIMIT)
  return ok({
    canSeeDetailedAnalytics,
    missedQuestionCount: missedQuestions.totalCount,
    missedQuestions: missedQuestions.items,
    readingSpeedWeeks: summarizeWeeklyReadingSpeed({ attempts: readingSpeedAttempts, weeks }),
    tagAccuracy,
    weakestTagId: findWeakestTag(tagAccuracy)?.tag.id ?? null,
  })
}

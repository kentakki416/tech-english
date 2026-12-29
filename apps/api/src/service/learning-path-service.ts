import { type LearningPathCompletion, listLockedGrammarChapterKeys, type PathProgress } from "@repo/domain"
import { ok, Result } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { buildLearningPathUnits, isDefinedPathTileKey, resolveLearningPathProgress } from "../lib/learning-path"
import type { GrammarContentRepository, LearningPathRepository, UserSubscriptionRepository } from "../repository"

import { findCurrentPlan } from "./plan-service"

export type LearningPathView = {
  pendingCelebrationTileKeys: string[]
  progress: PathProgress
}

/**
 * ユーザーの学習パスの進み具合（ユニットごとのマスの状態と現在地）と、埋まったが演出をまだ見ていないマスのキーを返す。今のユニットに無いマスのキーは演出待ちに含めない。
 * 今のプランで確認問題と章末テストに鍵のかかる章のユニットは鍵のマスにし、現在地はそれを飛ばす。プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const getLearningPath = async (
  userId: number,
  repo: {
    grammarContentRepository: GrammarContentRepository
    learningPathRepository: LearningPathRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<LearningPathView>> => {
  const [catalog, completions, plan] = await Promise.all([
    repo.grammarContentRepository.getCatalog(),
    /**
     * マスを埋めた活動の直後にホームへ戻ったときに、replica の遅れで埋まったマスと演出待ちが見えないのを避ける
     */
    repo.learningPathRepository.findCompletions(userId, { fromPrimary: true }),
    findCurrentPlan({ userId }, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
  ])
  const units = buildLearningPathUnits(catalog)
  /**
   * ユニットのキーは文法の章のキー
   */
  const lockedUnitKeys = listLockedGrammarChapterKeys(catalog, plan)
  return ok({
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(units, completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress({ completions, lockedUnitKeys, units }),
  })
}

/**
 * 学習パスのマスの演出を見たことを now の時刻で記録し、記録したマスごとに path_celebration_viewed を送って、記録した行を返す。
 * 演出済みのマスは記録し直さないので、同じキーが 2 回届いても 1 回目の時刻のまま。知らないキー・埋まっていないキーは無視する
 */
export const acknowledgePathCelebrations = async (
  input: { tileKeys: string[]; userId: number },
  repo: { learningPathRepository: LearningPathRepository },
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<LearningPathCompletion[]>> => {
  const celebratedCompletions = await repo.learningPathRepository.markCelebrated(input.userId, [...new Set(input.tileKeys)], deps.now)
  deps.eventTracker.trackAll(celebratedCompletions.map((completion) => ({
    name: "path_celebration_viewed",
    properties: { tile_key: completion.tileKey },
    source: "api",
    userId: input.userId,
  })))
  return ok(celebratedCompletions)
}

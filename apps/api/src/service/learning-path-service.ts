import type { PathProgress } from "@repo/domain"
import { ok, Result } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import { isDefinedPathTileKey, listLearningPathUnits, resolveLearningPathProgress } from "../lib/learning-path"
import type { GrammarContentRepository, LearningPathCompletion, LearningPathRepository } from "../repository"

export type LearningPathView = {
  pendingCelebrationTileKeys: string[]
  progress: PathProgress
}

export const getLearningPath = async (
  userId: number,
  repo: { grammarContentRepository: GrammarContentRepository; learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  const [units, completions] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    /**
     * マスを埋めた活動の直後にホームへ戻ったときに、replica の遅れで埋まったマスと演出待ちが見えないのを避ける
     */
    repo.learningPathRepository.findCompletions(userId, { fromPrimary: true }),
  ])
  return ok({
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(units, completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress({ completions, units }),
  })
}

/**
 * 演出済みのマスは記録し直さないので、同じキーが 2 回届いても 1 回目の時刻のまま。知らないキー・埋まっていないキーは無視する。
 * 戻り値は実際に記録した行
 */
export const acknowledgePathCelebrations = async (
  userId: number,
  tileKeys: string[],
  repo: { learningPathRepository: LearningPathRepository },
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<LearningPathCompletion[]>> => {
  const acknowledged = await repo.learningPathRepository.markCelebrated(userId, [...new Set(tileKeys)], deps.now)
  deps.eventTracker.trackAll(acknowledged.map((completion) => ({
    name: "path_celebration_viewed",
    properties: { tile_key: completion.tileKey },
    source: "api",
    userId,
  })))
  return ok(acknowledged)
}

import type { PathProgress } from "@repo/domain"
import { ok, Result } from "@repo/errors"

import { isDefinedPathTileKey, resolveLearningPathProgress } from "../lib/learning-path"
import type { LearningPathCompletion, LearningPathRepository } from "../repository"

/**
 * passageIdByTileKey は埋まったマスごとの、そのマスを埋めた挑戦の問題（挑戦の無いマスは null）。
 * pendingCelebrationTileKeys は演出をまだ見せていないマスを埋まった順に並べる
 */
export type LearningPathView = {
  passageIdByTileKey: ReadonlyMap<string, number | null>
  pendingCelebrationTileKeys: string[]
  progress: PathProgress
}

/**
 * 書き込まない。提出の直後にホームへ戻ったときに埋まったマスと演出待ちが見えるよう、primary から読む
 */
export const getLearningPath = async (
  userId: number,
  repo: { learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  const completions = await repo.learningPathRepository.findCompletions(userId, { fromPrimary: true })
  return ok({
    passageIdByTileKey: new Map(completions.map((completion) => [completion.tileKey, completion.passageId])),
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress(completions),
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
  deps: { now: Date },
): Promise<Result<LearningPathCompletion[]>> =>
  ok(await repo.learningPathRepository.markCelebrated(userId, [...new Set(tileKeys)], deps.now))

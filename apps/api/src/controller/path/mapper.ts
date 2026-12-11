import type { GetLearningPathResponse, PathTileTarget } from "@repo/api-schema"
import type { PathTileDefinition } from "@repo/domain"

import type { LearningPathView } from "../../service/learning-path-service"

/**
 * マスの行き先（文法の節か章末テスト）を API のレスポンスの形にする
 */
const convertTileTargetToResponse = (tile: PathTileDefinition): PathTileTarget => {
  switch (tile.kind) {
  case "grammar_section":
    return { section_key: tile.sectionKey, section_type: tile.sectionKind, type: "grammar_section" }
  case "grammar_test":
    return { chapter_key: tile.chapterKey, type: "grammar_test" }
  }
}

/**
 * 学習パスの進み（ユニットごとのマスの状態と埋めたマスの数・今のマス）と演出待ちのマスのキーを API のレスポンスの形にする。ユニットの order は 1 から振る
 */
export const convertLearningPathToResponse = (view: LearningPathView): GetLearningPathResponse => ({
  current_tile_key: view.progress.currentTile?.key ?? null,
  is_completed: view.progress.isCompleted,
  pending_celebration_tile_keys: view.pendingCelebrationTileKeys,
  units: view.progress.units.map((unitProgress, index) => ({
    chapter_key: unitProgress.unit.chapterKey,
    completed_tile_count: unitProgress.tiles.filter((tile) => tile.completedAt !== null).length,
    description: unitProgress.unit.description,
    is_completed: unitProgress.isCompleted,
    key: unitProgress.unit.key,
    order: index + 1,
    tiles: unitProgress.tiles.map((tileProgress) => ({
      completed_at: tileProgress.completedAt?.toISOString() ?? null,
      key: tileProgress.tile.key,
      kind: tileProgress.tile.kind,
      minutes: tileProgress.tile.minutes,
      state: tileProgress.state,
      target: convertTileTargetToResponse(tileProgress.tile),
      title: tileProgress.tile.title,
    })),
    title: unitProgress.unit.title,
  })),
})

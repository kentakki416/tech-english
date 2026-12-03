import type { GetLearningPathResponse, PathTileTarget } from "@repo/api-schema"
import type { PathTileDefinition } from "@repo/domain"

import type { LearningPathView } from "../../service/learning-path-service"

const convertTileTargetToResponse = (tile: PathTileDefinition, passageId: number | null): PathTileTarget => {
  switch (tile.kind) {
  case "grammar_section":
    return { section_key: tile.sectionKey, type: "grammar_section" }
  case "grammar_test":
    return { chapter_key: tile.chapterKey, type: "grammar_test" }
  case "reading":
    return { passage_id: passageId, type: "reading" }
  case "vocabulary":
    return { type: "vocabulary" }
  }
}

export const convertLearningPathToResponse = (view: LearningPathView): GetLearningPathResponse => ({
  current_tile_key: view.progress.currentTile?.key ?? null,
  is_completed: view.progress.isCompleted,
  pending_celebration_tile_keys: view.pendingCelebrationTileKeys,
  units: view.progress.units.map((unitProgress, index) => ({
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
      /**
       * 読解の行き先の問題は完了したマスだけに付ける（まだのマスで解く問題は決まっていない）
       */
      target: convertTileTargetToResponse(
        tileProgress.tile,
        tileProgress.completedAt === null ? null : view.passageIdByTileKey.get(tileProgress.tile.key) ?? null,
      ),
      title: tileProgress.tile.title,
    })),
    title: unitProgress.unit.title,
  })),
})

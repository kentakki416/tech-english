import type { GetLearningPathResponse } from "@repo/api-schema"

import { buildGrammarSectionHref, buildGrammarTestHref } from "@/features/grammar/grammar-toc"

export type LearningPathUnit = GetLearningPathResponse["units"][number]

export type LearningPathTile = LearningPathUnit["tiles"][number]

export type PathTileIconName = "check" | "grammar" | "practice" | "reward" | "star"

const TILE_STATE_LABEL: Record<LearningPathTile["state"], string> = {
  completed: "完了",
  current: "現在地",
  locked: "鍵",
  stranded: "未完了",
  upcoming: "未到達",
}

const describeTileKind = (tile: LearningPathTile): string => {
  if (tile.target.type === "grammar_test") return "章末テスト"
  return tile.target.section_type === "practice" ? "解く節" : "読む節"
}

export const buildTileAriaLabel = ({
  tile,
  tileIndex,
  unitOrder,
}: {
  tile: LearningPathTile
  tileIndex: number
  unitOrder: number
}): string =>
  `ユニット ${unitOrder} マス ${tileIndex + 1} ${describeTileKind(tile)} ${tile.title} ${TILE_STATE_LABEL[tile.state]} 約 ${tile.minutes} 分`

/**
 * 中黒で並べず、時間は括弧に入れる
 */
export const formatTileCaption = (tile: LearningPathTile): string => `${tile.title}（約 ${tile.minutes} 分）`

export const buildUnavailableTileHint = (tile: LearningPathTile): string =>
  tile.state === "locked" ? "Pro のプランで開きます" : `「${tile.title}」は前のマスを終えると開きます`

/**
 * 全部の章を終えたときは、達成したところまでを出す
 */
export const buildNextCardEyebrow = ({
  isPathCompleted,
  tileCount,
  tileIndex,
  unitOrder,
}: {
  isPathCompleted: boolean
  tileCount: number
  tileIndex: number
  unitOrder: number
}): string => (isPathCompleted ? `${unitOrder} 章まで完了` : `${tileIndex + 1} / ${tileCount} マス目`)

/**
 * 読む節はナビの文法と同じ開いた本、解く節は鉛筆、章末テストは星（1 つの意味に 1 つの形）。ユニットの最後は蛍籠の絵を置く
 */
export const resolveTileIcon = ({
  isLastOfUnit,
  tile,
}: {
  isLastOfUnit: boolean
  tile: LearningPathTile
}): PathTileIconName => {
  if (isLastOfUnit) return "reward"
  if (tile.state === "completed") return "check"
  if (tile.target.type === "grammar_test") return "star"
  return tile.target.section_type === "practice" ? "practice" : "grammar"
}

/**
 * 完了したマスも同じ節・章末テストを開く（復習）。押せるかどうかは api の state で決め、web で判定しない
 */
export const resolveTileHref = (tile: LearningPathTile): string | null => {
  if (tile.state === "locked" || tile.state === "upcoming") return null
  return tile.target.type === "grammar_section"
    ? buildGrammarSectionHref(tile.target.section_key)
    : buildGrammarTestHref(tile.target.chapter_key)
}

export const findCurrentTile = (units: LearningPathUnit[], currentTileKey: string | null): LearningPathTile | null => {
  if (currentTileKey === null) return null
  for (const unit of units) {
    const tile = unit.tiles.find(candidate => candidate.key === currentTileKey)
    if (tile) return tile
  }
  return null
}

export const findLastTileKey = (units: LearningPathUnit[]): string | null => units.at(-1)?.tiles.at(-1)?.key ?? null

export const countCompletedTiles = (units: LearningPathUnit[]): number =>
  units.reduce((sum, unit) => sum + unit.completed_tile_count, 0)

import type { GetLearningPathResponse } from "@repo/api-schema"

import { buildGrammarChapterHref, buildGrammarSectionHref, buildGrammarTestHref, formatGrammarMinutes } from "@/features/grammar/grammar-toc"
import { formatIsoDateInTimeZone } from "@/libs/format"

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

/**
 * 学習パスのマスの種類の名前（「章末テスト」「解く節」「読む節」）を返す
 */
const describeTileKind = (tile: LearningPathTile): string => {
  if (tile.target.type === "grammar_test") return "章末テスト"
  return tile.target.section_type === "practice" ? "解く節" : "読む節"
}

/**
 * 学習パスのマスの読み上げの名前を作る。ユニットの番号・マスの番号・種類・題・状態・所要時間を空白で並べる
 */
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
 * 学習パスのマスの見出しを「題（約 N 分）」にする（中黒で並べず、時間は括弧に入れる）
 */
export const formatTileCaption = (tile: LearningPathTile): string => `${tile.title}（${formatGrammarMinutes(tile.minutes)}）`

/**
 * まだ届いていないマスの案内の文を返す。前のマスを終えると開くことを伝える
 */
export const buildUnavailableTileHint = (tile: LearningPathTile): string => `「${tile.title}」は前のマスを終えると開きます`

/**
 * 次の 1 マスのカードの上に出す、位置の文を作る。学習パスを全部終えていれば達成したところまで（「N 章まで完了」）、そうでなければ「M / 全マス数 マス目」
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
 * 学習パスのマスのアイコンを決める。ユニットの最後は reward（蛍籠の絵）、完了したマスは check、章末テストは star（星）、
 * 解く節は practice（鉛筆）、読む節は grammar（ナビの文法と同じ開いた本）。1 つの意味に 1 つの形を当てる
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
 * 学習パスのマスを押したときに開く節・章末テストの URL を返す。鍵のマスとまだ届いていないマス（state が locked・upcoming）は null で、
 * 完了したマスも同じ節・章末テストを開く（復習）
 */
export const resolveTileHref = (tile: LearningPathTile): string | null => {
  // 押せるかどうかは api の state で決め、web で判定しない
  if (tile.state === "locked" || tile.state === "upcoming") return null
  return tile.target.type === "grammar_section"
    ? buildGrammarSectionHref(tile.target.section_key)
    : buildGrammarTestHref(tile.target.chapter_key)
}

/**
 * 次の 1 マスのカードの主要ボタン（actionHref へ移る）が、マス（tile）の文法の節を開くかを返す。章末テストのマスと、マスと違う行き先（全部の章を終えた後の読解など）は false
 */
export const isTileSectionEntry = ({ actionHref, tile }: { actionHref: string, tile: LearningPathTile }): boolean =>
  tile.target.type === "grammar_section" && actionHref === buildGrammarSectionHref(tile.target.section_key)

/**
 * 鍵のマスの、Free でも読める解説の URL を返す。節は節のページ、章末テストは章のトップ（節の一覧から解説を開く）
 */
export const resolveLockedTileReadHref = (tile: LearningPathTile): string =>
  tile.target.type === "grammar_section" ? buildGrammarSectionHref(tile.target.section_key) : buildGrammarChapterHref(tile.target.chapter_key)

/**
 * 学習パスのユニットの中から、現在地のマス（currentTileKey）を探す。現在地が無い・見つからなければ null
 */
export const findCurrentTile = (units: LearningPathUnit[], currentTileKey: string | null): LearningPathTile | null => {
  if (currentTileKey === null) return null
  for (const unit of units) {
    const tile = unit.tiles.find(candidate => candidate.key === currentTileKey)
    if (tile) return tile
  }
  return null
}

/**
 * 学習パスの鍵でないマスのうち、最後のマスのキーを返す。鍵でないマスが無ければ null
 */
export const findLastUnlockedTileKey = (units: LearningPathUnit[]): string | null =>
  units.flatMap(unit => unit.tiles).findLast(tile => tile.state !== "locked")?.key ?? null

/**
 * 学習パスに鍵のマス（今のプランで問題を解けない章のマス）があるかを返す
 */
export const hasLockedTile = (units: LearningPathUnit[]): boolean => units.some(unit => unit.tiles.some(tile => tile.state === "locked"))

/**
 * 学習パスの全部のユニットで、完了したマスの数を合計する
 */
export const countCompletedTiles = (units: LearningPathUnit[]): number =>
  units.reduce((sum, unit) => sum + unit.completed_tile_count, 0)

/**
 * 学習パスに、date（利用者のタイムゾーン timeZone での `YYYY-MM-DD`）に埋まったマスがあるかを返す
 */
export const hasCompletedTileOnDate = ({ date, timeZone, units }: { date: string, timeZone: string, units: LearningPathUnit[] }): boolean =>
  units.some(unit => unit.tiles.some(tile => tile.completed_at !== null && formatIsoDateInTimeZone(tile.completed_at, timeZone) === date))

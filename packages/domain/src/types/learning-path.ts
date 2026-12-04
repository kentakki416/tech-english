import type { PATH_TILE_KINDS, PATH_TILE_STATES } from "../const/learning-path"

export type PathTileKind = (typeof PATH_TILE_KINDS)[number]

export type PathTileState = (typeof PATH_TILE_STATES)[number]

/**
 * 読解・単語のマスは条件で満たす枠（どの問題・どのカードでもよい）。文法のマスは決まった 1 つの節・章を指す
 */
export type PathTileDefinition =
  | { key: string; kind: "reading" | "vocabulary"; minutes: number; title: string }
  | { key: string; kind: "grammar_section"; minutes: number; sectionKey: string; title: string }
  | { chapterKey: string; key: string; kind: "grammar_test"; minutes: number; title: string }

export type PathUnitDefinition = {
  description: string
  key: string
  tiles: readonly PathTileDefinition[]
  title: string
}

export type PathCompletion = {
  completedAt: Date
  tileKey: string
}

/**
 * 単語の答えの answeredCount は現在地が始まった後に保存された答えの数（この答えを含む）、
 * remainingCount は今日の復習と新しい単語の残り
 */
export type PathActivityFacts =
  | { kind: "reading_submission" }
  | { answeredCount: number; kind: "vocabulary_review"; remainingCount: number }

export type PathTileProgress = {
  completedAt: Date | null
  state: PathTileState
  tile: PathTileDefinition
}

/**
 * completedAt はユニットのマスのうち最後に埋まった時刻（全部のマスが埋まったときだけ）
 */
export type PathUnitProgress = {
  completedAt: Date | null
  isCompleted: boolean
  tiles: PathTileProgress[]
  unit: PathUnitDefinition
}

/**
 * currentTileStartedAt は定義の順で一番後ろの埋まったマスの完了の時刻。埋まったマスが無ければ null。
 * isCompleted は現在地が無い（定義の順で一番後ろの埋まったマスより後に、鍵でないマスが無い。取り残しが残っていても true）
 */
export type PathProgress = {
  currentTile: PathTileDefinition | null
  currentTileStartedAt: Date | null
  isCompleted: boolean
  units: PathUnitProgress[]
}

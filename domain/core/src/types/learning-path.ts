import type { PATH_TILE_KINDS, PATH_TILE_STATES } from "../const/learning-path"

import type { GrammarSectionKind } from "./grammar"

export type PathTileKind = (typeof PATH_TILE_KINDS)[number]

export type PathTileState = (typeof PATH_TILE_STATES)[number]

export type PathTileDefinition =
  | { key: string; kind: "grammar_section"; minutes: number; sectionKey: string; sectionKind: GrammarSectionKind; title: string }
  | { chapterKey: string; key: string; kind: "grammar_test"; minutes: number; title: string }

export type PathUnitDefinition = {
  chapterKey: string
  description: string
  key: string
  tiles: readonly PathTileDefinition[]
  title: string
}

export type PathActivityFacts =
  | { kind: "grammar_section_completion"; sectionKey: string }
  | { chapterKey: string; kind: "grammar_test_submission" }

export type PathCompletion = {
  completedAt: Date
  tileKey: string
}

/**
 * isActivityTile はマスを活動で埋めるか（false なら、先に終えていた節・章末テストのマスを活動なしで埋める）
 */
export type PathTileFill = {
  isActivityTile: boolean
  tile: PathTileDefinition
}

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
 * isCompleted は現在地が無い（定義の順で一番後ろの埋まったマスより後に、鍵でないマスが無い。取り残しが残っていても true）。
 * マスが 1 つも無ければ false
 */
export type PathProgress = {
  currentTile: PathTileDefinition | null
  currentTileStartedAt: Date | null
  isCompleted: boolean
  units: PathUnitProgress[]
}

export type LearningPathCompletion = PathCompletion & {
  id: number
  celebratedAt: Date | null
  grammarActivityId: number | null
  tileKind: PathTileKind
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 学習パスのどこまで来たか。unitStates はユニットごとの状態（定義の順）で、マスの状態と同じ名前を使う
 */
export type PathReach = {
  completedUnitCount: number
  /**
   * 現在地のマスのあるユニットの番号（1 から）。パスを終えた・進めるマスが無ければ null
   */
  currentUnitNumber: number | null
  /**
   * マスを 1 つでも埋めたか
   */
  hasStarted: boolean
  unitStates: PathTileState[]
}

/**
 * まだ終えていないユニットが、予定どおりに学んだときに終わる見込みの日
 */
export type PathUnitForecast = Pick<PathUnitDefinition, "title"> & {
  completionDate: string
  unitNumber: number
}

export type PathForecast = {
  /**
   * 見通しで飛ばした、鍵のマスのある（終えていない）ユニットの数
   */
  lockedUnitCount: number
  /**
   * 目標日までに終わる見込みのユニットのうち、一番先のものの番号。目標日が無い・目標日までに終わるユニットが無ければ null
   */
  targetUnitNumber: number | null
  /**
   * まだ終えていない、鍵の無いユニットを定義の順に
   */
  units: PathUnitForecast[]
}

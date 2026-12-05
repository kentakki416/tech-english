import { z } from "zod"

import { GRAMMAR_SECTION_KINDS, PATH_TILE_KINDS, PATH_TILE_STATES } from "@repo/domain"

// ========================================================
// GET /api/path - 学習パスのボード
// ========================================================

/**
 * マスを押したときの行き先。section_type は節の種類（読む節・解く節）
 */
export const pathTileTargetSchema = z.discriminatedUnion("type", [
  z.object({ section_key: z.string(), section_type: z.enum(GRAMMAR_SECTION_KINDS), type: z.literal("grammar_section") }),
  z.object({ chapter_key: z.string(), type: z.literal("grammar_test") }),
])

/**
 * マス。completed_at は埋まった時刻（まだなら null）
 */
export const pathTileSchema = z.object({
  completed_at: z.string().nullable(),
  key: z.string(),
  kind: z.enum(PATH_TILE_KINDS),
  minutes: z.number().int(),
  state: z.enum(PATH_TILE_STATES),
  target: pathTileTargetSchema,
  title: z.string(),
})

/**
 * ユニット（文法の 1 章）。order は 1 から。chapter_key は章のページの行き先（key と同じ値）
 */
export const pathUnitSchema = z.object({
  chapter_key: z.string(),
  completed_tile_count: z.number().int(),
  description: z.string(),
  is_completed: z.boolean(),
  key: z.string(),
  order: z.number().int(),
  tiles: z.array(pathTileSchema),
  title: z.string(),
})

/**
 * ボードのレスポンススキーマ。current_tile_key は現在地が無ければ（全部完了・ユニットが無い）null。
 * is_completed はマスが 1 つも無ければ false。
 * pending_celebration_tile_keys は演出をまだ見せていないマスを埋まった順に並べる（今のユニットに無いキーは入れない）
 */
export const getLearningPathResponseSchema = z.object({
  current_tile_key: z.string().nullable(),
  is_completed: z.boolean(),
  pending_celebration_tile_keys: z.array(z.string()),
  units: z.array(pathUnitSchema),
})

export type PathTileTarget = z.infer<typeof pathTileTargetSchema>
export type PathTile = z.infer<typeof pathTileSchema>
export type PathUnit = z.infer<typeof pathUnitSchema>
export type GetLearningPathResponse = z.infer<typeof getLearningPathResponseSchema>

// ========================================================
// POST /api/path/celebrations - マスの演出を見せたことの記録
// ========================================================

export const ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES = 50

/**
 * 演出を見せたことの記録のリクエストスキーマ。知らないキー・埋まっていないキー・演出済みのキーが混じっていてもよい（204）
 */
export const acknowledgePathCelebrationsRequestSchema = z.object({
  tile_keys: z.array(z.string().min(1).max(200)).min(1).max(ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES),
})

export type AcknowledgePathCelebrationsRequest = z.infer<typeof acknowledgePathCelebrationsRequestSchema>

import { learningPathCompletions } from "@repo/db"

import { testDb } from "../controller/setup"

type LearningPathCompletionInsert = typeof learningPathCompletions.$inferInsert

/**
 * 埋まったマスを入れる。既定は活動なし（挑戦・答えの ID が NULL）で演出待ち
 */
export const insertPathCompletion = async (
  userId: number,
  values: Pick<LearningPathCompletionInsert, "completedAt" | "tileKey" | "tileKind"> & Partial<LearningPathCompletionInsert>,
) => {
  const [row] = await testDb.insert(learningPathCompletions).values({ userId, ...values }).returning()
  return row
}

/**
 * 準備運動の 5 マスのうち、先頭から count マスを 1 時間おきに埋める（最初のマスは start）
 */
export const insertWarmupCompletions = async (userId: number, count: number, start: Date) => {
  const tiles = [
    { tileKey: "warmup.reading-1", tileKind: "reading" },
    { tileKey: "warmup.vocabulary-1", tileKind: "vocabulary" },
    { tileKey: "warmup.reading-2", tileKind: "reading" },
    { tileKey: "warmup.vocabulary-2", tileKind: "vocabulary" },
    { tileKey: "warmup.reading-3", tileKind: "reading" },
  ] as const
  const rows = []
  for (const [index, tile] of tiles.slice(0, count).entries()) {
    rows.push(await insertPathCompletion(userId, { ...tile, completedAt: new Date(start.getTime() + index * 60 * 60 * 1000) }))
  }
  return rows
}

import { learningPathCompletions } from "@repo/db"

import { testDb } from "../controller/setup"

type LearningPathCompletionInsert = typeof learningPathCompletions.$inferInsert

/**
 * 埋まったマスを入れる。既定は演出待ち
 */
export const insertPathCompletion = async (
  userId: number,
  values: Pick<LearningPathCompletionInsert, "completedAt" | "tileKey" | "tileKind"> & Partial<LearningPathCompletionInsert>,
) => {
  const [row] = await testDb.insert(learningPathCompletions).values({ userId, ...values }).returning()
  return row
}

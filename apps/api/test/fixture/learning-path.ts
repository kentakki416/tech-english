import { learningPathCompletions } from "@repo/db"

import { testDb } from "../controller/setup"

type LearningPathCompletionInsert = typeof learningPathCompletions.$inferInsert

/**
 * ユーザーの学習パスの埋まったマス（`learning_path_completions` テーブルの行）を入れ、入れた行を返す。celebratedAt を渡さなければ演出待ちになる
 */
export const insertPathCompletion = async (
  userId: number,
  values: Pick<LearningPathCompletionInsert, "completedAt" | "tileKey" | "tileKind"> & Partial<LearningPathCompletionInsert>,
) => {
  const [row] = await testDb.insert(learningPathCompletions).values({ userId, ...values }).returning()
  return row
}

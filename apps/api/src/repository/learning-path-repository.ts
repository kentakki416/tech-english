import type { LearningPathCompletion } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type InsertLearningPathCompletionInput = Omit<LearningPathCompletion, "id" | "celebratedAt" | "createdAt" | "updatedAt">

export type LearningPathReadOptions = TransactionReadOptions

export interface LearningPathRepository {
  /**
   * そのユーザーの埋まったマスを completed_at, id の順に全部返す
   */
  findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletion[]>
  /**
   * 学習パスの埋まったマスを入れ、入った行だけを返す。一意の索引（同じマス・同じ活動）にぶつかった行は入れない。空の配列なら何もせず空の配列
   */
  insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]>
  /**
   * 埋まったマスのジャンプの演出を見せたことを記録する。そのユーザーの celebrated_at が NULL でキーが合う行だけに celebratedAt を入れ、
   * 更新した行を返す。空の配列なら何もせず空の配列
   */
  markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]>
}

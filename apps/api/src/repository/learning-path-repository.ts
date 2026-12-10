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
   * 一意の索引（同じマス）にぶつかった行は入れず、入った行だけを返す
   */
  insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]>
  /**
   * そのユーザーの celebrated_at が NULL でキーが合う行だけに celebratedAt を入れ、更新した行を返す
   */
  markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]>
}

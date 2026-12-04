import type { PathTileKind } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type LearningPathCompletion = {
  id: number
  celebratedAt: Date | null
  completedAt: Date
  readingAttemptId: number | null
  tileKey: string
  tileKind: PathTileKind
  vocabularyReviewId: number | null
}

/**
 * passageId は読解のマスを埋めた挑戦の問題。挑戦が無い（読解以外のマス・ソースの削除で挑戦が消えた）なら null
 */
export type LearningPathCompletionWithPassage = LearningPathCompletion & { passageId: number | null }

export type InsertLearningPathCompletionInput = Omit<LearningPathCompletion, "id" | "celebratedAt"> & { userId: number }

/**
 * tx を渡すと、そのトランザクションで書いたばかりの行も見える（fromPrimary より優先する）
 */
export type LearningPathReadOptions = ReadOptions & { tx?: TransactionContext }

export interface LearningPathRepository {
  /**
   * since より後（created_at）に保存された単語帳の答えの数。since が null なら studyDate の日の答えの数
   */
  countVocabularyReviewsSince(userId: number, range: { since: Date | null; studyDate: string }, tx: TransactionContext): Promise<number>
  /**
   * そのユーザーの埋まったマスを completed_at, id の順に全部返す
   */
  findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletionWithPassage[]>
  /**
   * (user_id, client_review_id) の答えの id。無ければ null
   */
  findVocabularyReviewId(userId: number, clientReviewId: string, tx: TransactionContext): Promise<number | null>
  /**
   * 一意の索引（同じマス・同じ活動）にぶつかった行は入れず、入った行だけを返す
   */
  insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]>
  /**
   * そのユーザーの celebrated_at が NULL でキーが合う行だけに celebratedAt を入れ、更新した行を返す
   */
  markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]>
}

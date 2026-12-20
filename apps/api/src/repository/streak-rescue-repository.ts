import type { StreakRescue, StreakRescueReason, StreakRescueUse } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export interface StreakRescueRepository {
  /**
   * そのユーザーの救済の行を earned_on・id の順に全部返す
   */
  findByUserId(userId: number, options?: TransactionReadOptions): Promise<StreakRescue[]>
  /**
   * earnedOn の日に reason で増えた未使用の救済を 1 つ入れる。一意（同じユーザーの同じ日）に当たれば何もせず false
   */
  insertEarned(userId: number, earnedOn: string, reason: StreakRescueReason, tx: TransactionContext): Promise<boolean>
  /**
   * 救済を使った日（used_on）を書く。used_on が NULL の行だけを更新する。同じユーザーの同じ日、または増えた日かそれより前の日に使おうとすると throw する
   */
  markUsed(uses: readonly StreakRescueUse[], tx: TransactionContext): Promise<void>
}

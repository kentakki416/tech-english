import type { UserPlanChange } from "@repo/domain"

import type { TransactionContext } from "./transaction"

/**
 * プランの変更の履歴（user_plan_changes。追記だけ）のリポジトリ
 */
export interface UserPlanChangeRepository {
  /**
   * 履歴に 1 行足す
   */
  create(change: Omit<UserPlanChange, "id" | "createdAt" | "updatedAt">, tx: TransactionContext): Promise<void>
  /**
   * ユーザーの履歴を、変えた時刻の新しい順に limit 件まで返す（同じ時刻なら後に足した行が先）
   */
  findRecentByUserId(userId: number, limit: number): Promise<UserPlanChange[]>
}

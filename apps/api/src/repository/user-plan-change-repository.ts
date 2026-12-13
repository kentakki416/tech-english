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
}

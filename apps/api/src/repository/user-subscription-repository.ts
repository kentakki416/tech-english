import type { UserSubscription } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type UpsertUserSubscriptionInput = Omit<UserSubscription, "id" | "createdAt" | "updatedAt">

/**
 * ユーザーの今のプラン（user_subscriptions。1 ユーザー 1 行）のリポジトリ
 */
export interface UserSubscriptionRepository {
  /**
   * ユーザーのプランの行を、期限切れでもそのまま返す。行が無ければ null で、options の tx を渡すとそのトランザクションで読む
   */
  findByUserId(userId: number, options?: TransactionReadOptions): Promise<UserSubscription | null>
  /**
   * ユーザーのプランの行を、渡した値で作るか上書きする（user_id で 1 行）
   */
  upsert(subscription: UpsertUserSubscriptionInput, tx: TransactionContext): Promise<void>
}

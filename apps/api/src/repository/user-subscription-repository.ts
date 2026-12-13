import type { UserSubscription } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type UpsertUserSubscriptionInput = Omit<UserSubscription, "id" | "createdAt" | "updatedAt">

/**
 * ユーザーの今のプラン（user_subscriptions。1 ユーザー 1 行）のリポジトリ。
 * 書き込むのは Stripe の webhook だけ（手で付けるプランは packages/db のコマンドと seed が書く）
 */
export interface UserSubscriptionRepository {
  /**
   * ユーザーのプランの行を返す。行が無ければ null。期限切れの行もそのまま返す（今のプランは、全員 Pro の期間も含めて resolvePlan が決める）。
   * options の tx を渡すと、そのトランザクションで読む
   */
  findByUserId(userId: number, options?: TransactionReadOptions): Promise<UserSubscription | null>
  /**
   * ユーザーのプランの行を、渡した値で作るか上書きする（user_id で 1 行）
   */
  upsert(subscription: UpsertUserSubscriptionInput, tx: TransactionContext): Promise<void>
}

import type { UserSubscription } from "@repo/domain"

/**
 * ユーザーの今のプラン（user_subscriptions。1 ユーザー 1 行）のリポジトリ。
 * 書き込みのメソッドを持たない（決済をつなぐまで、プランを変えるのは packages/db のコマンドと seed だけ）
 */
export interface UserSubscriptionRepository {
  /**
   * ユーザーのプランの行を返す。行が無ければ null。期限切れの行もそのまま返す（今のプランは、全員 Pro の期間も含めて resolvePlan が決める）
   */
  findByUserId(userId: number): Promise<UserSubscription | null>
}

import type { UserSubscription } from "@repo/domain"

/**
 * ユーザーの今のプラン（user_subscriptions。1 ユーザー 1 行）のリポジトリ。
 * 書き込みのメソッドを持たない（決済をつなぐまで、プランを変えるのは packages/db のコマンドと seed だけ）
 */
export interface UserSubscriptionRepository {
  /**
   * 行が無ければ null（= Free）。期限切れの行もそのまま返す（プランの判定は resolvePlan）
   */
  findByUserId(userId: number): Promise<UserSubscription | null>
}

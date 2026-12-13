import type { StripeCustomer } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

/**
 * ユーザーの Stripe の顧客（stripe_customers。1 ユーザー 1 行）のリポジトリ
 */
export interface StripeCustomerRepository {
  /**
   * ユーザーの顧客の行を作り、その行を返す。ユーザーの行がもうあれば作らずに、ある行を返す
   */
  create(input: Pick<StripeCustomer, "stripeCustomerId" | "userId">): Promise<StripeCustomer>
  /**
   * Stripe の顧客 ID の行を返す。無ければ null。options の tx を渡すと、そのトランザクションで読む
   */
  findByStripeCustomerId(stripeCustomerId: string, options?: TransactionReadOptions): Promise<StripeCustomer | null>
  /**
   * ユーザーの顧客の行を返す。無ければ null。options の tx を渡すとそのトランザクションで、fromPrimary を渡すと primary から読む
   */
  findByUserId(userId: number, options?: TransactionReadOptions): Promise<StripeCustomer | null>
  /**
   * ユーザーが無料体験を使ったことを usedAt で覚える。もう覚えていれば最初の時刻のまま変えない
   */
  markTrialUsed(userId: number, usedAt: Date, tx: TransactionContext): Promise<void>
}

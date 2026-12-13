import type { TransactionContext } from "./transaction"

/**
 * 処理を終えた Stripe の webhook のイベント（stripe_webhook_events）のリポジトリ
 */
export interface StripeWebhookEventRepository {
  /**
   * イベントを処理済みとして覚えているかを返す
   */
  exists(eventId: string): Promise<boolean>
  /**
   * イベントを処理済みとして覚え、初めて覚えたら true を返す。もう覚えていれば何もせず false を返す
   */
  record(event: { eventId: string, eventType: string }, processedAt: Date, tx: TransactionContext): Promise<boolean>
}

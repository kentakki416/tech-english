import { DrizzleClient, eq, stripeWebhookEvents } from "@repo/db"

import type { StripeWebhookEventRepository } from "../stripe-webhook-event-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

export class DrizzleStripeWebhookEventRepository implements StripeWebhookEventRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async exists(eventId: string): Promise<boolean> {
    const rows = await this._db
      .select({ id: stripeWebhookEvents.id })
      .from(stripeWebhookEvents)
      .where(eq(stripeWebhookEvents.eventId, eventId))
      .limit(1)
    return rows.length > 0
  }

  public async record(event: { eventId: string, eventType: string }, processedAt: Date, tx: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .insert(stripeWebhookEvents)
      .values({ ...event, processedAt })
      /**
       * 同じイベントが同時に届いたとき、後の方は先の方のコミットを待ってから何もしない
       */
      .onConflictDoNothing({ target: stripeWebhookEvents.eventId })
      .returning({ id: stripeWebhookEvents.id })
    return rows.length > 0
  }
}

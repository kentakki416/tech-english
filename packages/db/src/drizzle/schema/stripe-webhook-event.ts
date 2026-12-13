import { pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

/**
 * 処理を終えた Stripe の webhook のイベント（追記だけ）。同じイベントが何度届いても 1 回だけ反映するために覚える
 *
 * users を参照しない（削除したユーザーのイベントも、届いたら処理済みにする）。
 */
export const stripeWebhookEvents = pgTable(
  "stripe_webhook_events",
  {
    id: serial("id").primaryKey(),
    eventId: text("event_id").notNull(),
    eventType: text("event_type").notNull(),
    processedAt: timestamp("processed_at", { mode: "date", precision: 3 }).notNull(),
  },
  (table) => [
    uniqueIndex("stripe_webhook_events_event_id_key").on(table.eventId),
  ],
)

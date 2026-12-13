import { foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

/**
 * ユーザーの Stripe の顧客（1 ユーザー 1 行）。初めて申し込みを始めたときに作る。
 * 顧客 ID を users に置かないのは、ユーザーの基本情報と課金の情報を混ぜないため
 *
 * users の削除で cascade する。
 */
export const stripeCustomers = pgTable(
  "stripe_customers",
  {
    id: serial("id").primaryKey(),
    stripeCustomerId: text("stripe_customer_id").notNull(),
    /**
     * 無料体験のある購読を初めて受け取った時刻。体験は 1 人 1 回なので、ある人には体験を付けない
     */
    trialUsedAt: timestamp("trial_used_at", { mode: "date", precision: 3 }),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "stripe_customers_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("stripe_customers_user_id_key").on(table.userId),
    uniqueIndex("stripe_customers_stripe_customer_id_key").on(table.stripeCustomerId),
  ],
)

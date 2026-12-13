import { sql } from "drizzle-orm"
import { boolean, check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { BILLING_INTERVALS, PLAN_SOURCES, PLANS, SUBSCRIPTION_STATUSES } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * ユーザーの今のプラン（1 ユーザー 1 行）。Free は行を作らない（行が無い = Free）。
 * Stripe の購読（source が stripe）は webhook で Stripe の今の状態に書き換え、終わった購読の行も消さずに残す
 *
 * users の削除で cascade する（アカウント削除でプランも消すため）。
 */
export const userSubscriptions = pgTable(
  "user_subscriptions",
  {
    id: serial("id").primaryKey(),
    billingInterval: text("billing_interval", { enum: BILLING_INTERVALS }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    endsAt: timestamp("ends_at", { mode: "date", precision: 3 }),
    note: text("note"),
    plan: text("plan", { enum: PLANS }).notNull(),
    source: text("source", { enum: PLAN_SOURCES }).notNull(),
    startsAt: timestamp("starts_at", { mode: "date", precision: 3 }).notNull(),
    status: text("status", { enum: SUBSCRIPTION_STATUSES }).notNull().default("active"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    trialEndsAt: timestamp("trial_ends_at", { mode: "date", precision: 3 }),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "user_subscriptions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("user_subscriptions_user_id_key").on(table.userId),
    uniqueIndex("user_subscriptions_stripe_subscription_id_key").on(table.stripeSubscriptionId),
    check("user_subscriptions_billing_interval_check", sql`${table.billingInterval} IN (${joinSqlValues(BILLING_INTERVALS)})`),
    check("user_subscriptions_plan_check", sql`${table.plan} IN (${joinSqlValues(PLANS)})`),
    check("user_subscriptions_source_check", sql`${table.source} IN (${joinSqlValues(PLAN_SOURCES)})`),
    check("user_subscriptions_status_check", sql`${table.status} IN (${joinSqlValues(SUBSCRIPTION_STATUSES)})`),
    check("user_subscriptions_period_check", sql`${table.endsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`),
  ],
)

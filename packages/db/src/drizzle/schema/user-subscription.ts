import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * ユーザーの今のプラン（1 ユーザー 1 行）。Free は行を作らない（行が無い = Free）
 *
 * users の削除で cascade する（アカウント削除でプランも消すため）。
 */
export const userSubscriptions = pgTable(
  "user_subscriptions",
  {
    id: serial("id").primaryKey(),
    endsAt: timestamp("ends_at", { mode: "date", precision: 3 }),
    note: text("note"),
    plan: text("plan", { enum: PLANS }).notNull(),
    source: text("source", { enum: PLAN_SOURCES }).notNull(),
    startsAt: timestamp("starts_at", { mode: "date", precision: 3 }).notNull(),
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
    check("user_subscriptions_plan_check", sql`${table.plan} IN (${joinSqlValues(PLANS)})`),
    check("user_subscriptions_source_check", sql`${table.source} IN (${joinSqlValues(PLAN_SOURCES)})`),
    check("user_subscriptions_period_check", sql`${table.endsAt} IS NULL OR ${table.endsAt} > ${table.startsAt}`),
  ],
)

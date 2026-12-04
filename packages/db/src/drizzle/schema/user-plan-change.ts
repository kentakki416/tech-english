import { sql } from "drizzle-orm"
import { check, foreignKey, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core"

import { type Plan, PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * プランの変更の履歴（追記だけ）。user_subscriptions は上書きするので、いつ Pro になり外れたかはここにしか残らない
 *
 * users の削除で cascade する（アカウント削除で履歴も消すため）。
 */
export const userPlanChanges = pgTable(
  "user_plan_changes",
  {
    id: serial("id").primaryKey(),
    changedAt: timestamp("changed_at", { mode: "date", precision: 3 }).notNull(),
    /**
     * 変えた後の期限。NULL は期限なし。同じプランで期限だけ変えたときも 1 行足すので、いつからいつまで何だったかを追える
     */
    endsAt: timestamp("ends_at", { mode: "date", precision: 3 }),
    /**
     * 変える前の時刻での実際のプラン（期限切れの行なら free）
     */
    fromPlan: text("from_plan", { enum: PLANS }).notNull(),
    reason: text("reason"),
    source: text("source", { enum: PLAN_SOURCES }).notNull(),
    toPlan: text("to_plan", { enum: PLANS }).notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "user_plan_changes_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    index("user_plan_changes_user_id_changed_at_idx").on(table.userId, table.changedAt),
    /**
     * Free に期限は無い
     */
    check("user_plan_changes_ends_at_check", sql`${table.toPlan} <> ${"free" satisfies Plan} OR ${table.endsAt} IS NULL`),
    check("user_plan_changes_from_plan_check", sql`${table.fromPlan} IN (${joinSqlValues(PLANS)})`),
    check("user_plan_changes_source_check", sql`${table.source} IN (${joinSqlValues(PLAN_SOURCES)})`),
    check("user_plan_changes_to_plan_check", sql`${table.toPlan} IN (${joinSqlValues(PLANS)})`),
  ],
)

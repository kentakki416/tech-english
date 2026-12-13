import { sql } from "drizzle-orm"
import { check, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core"

import { type Plan, PLAN_SOURCES, PLANS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"

/**
 * プランの変更の履歴（追記だけ）。user_subscriptions は上書きするので、いつ Pro になり外れたかはここにしか残らない
 *
 * users に外部キーを張らず、アカウントを削除しても行を残す（削除と一緒に消してよいかは帳簿の保存の義務と合わせて確かめる）。
 * 行を足すのは、同じトランザクションで users の行があることを確かめた後だけ。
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

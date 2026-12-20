import { sql } from "drizzle-orm"
import { check, date, foreignKey, integer, pgTable, serial, text, uniqueIndex } from "drizzle-orm/pg-core"

import { STREAK_RESCUE_REASONS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * 連続日数の救済（1 つ 1 行）。used_on が NULL の行が使える救済
 *
 * users の削除で cascade する。持てる数の上限は DB の制約にせず、増やす側が users の行のロックの中で数えて守る
 */
export const streakRescues = pgTable(
  "streak_rescues",
  {
    id: serial("id").primaryKey(),
    /**
     * 増やした活動の study_date
     */
    earnedOn: date("earned_on", { mode: "string" }).notNull(),
    /**
     * 増えた理由（STREAK_RESCUE_REASONS）。DB の default は、この列を書かない前の版の api が行を作るときのため
     */
    reason: text("reason", { enum: STREAK_RESCUE_REASONS }).notNull().default("streak"),
    /**
     * 救済でお休みにした日（使った活動の日ではない）
     */
    usedOn: date("used_on", { mode: "string" }),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "streak_rescues_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    /**
     * 同じ日に 2 つ増えない（同じ日の 2 回目の活動は insert が何もしない）
     */
    uniqueIndex("streak_rescues_user_id_earned_on_key").on(table.userId, table.earnedOn),
    /**
     * 同じ日に 2 つ使わない
     */
    uniqueIndex("streak_rescues_user_id_used_on_key").on(table.userId, table.usedOn).where(sql`${table.usedOn} IS NOT NULL`),
    check("streak_rescues_reason_check", sql`${table.reason} IN (${joinSqlValues(STREAK_RESCUE_REASONS)})`),
    check("streak_rescues_used_on_check", sql`${table.usedOn} IS NULL OR ${table.usedOn} > ${table.earnedOn}`),
  ],
)

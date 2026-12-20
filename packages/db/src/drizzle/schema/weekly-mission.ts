import { sql } from "drizzle-orm"
import { boolean, check, date, foreignKey, integer, pgTable, serial, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

/**
 * 週のミッション（1 ユーザー 1 週 1 行）。課題の数（3 つの target）はその週に初めて数える活動をしたときに決めて書き、その週の間は変えない。
 * 進みは持たず、活動の記録から数える
 *
 * users の削除で cascade する（アカウント削除でミッションも消すため）
 */
export const weeklyMissions = pgTable(
  "weekly_missions",
  {
    id: serial("id").primaryKey(),
    /**
     * 達成させた活動のキー（`{活動の種類}:{活動の ID}`）。報酬の API が、この活動で達成したかを比べる
     */
    completedActivityKey: varchar("completed_activity_key", { length: 100 }),
    /**
     * 達成した時刻（活動の時刻）。NULL なら未達成
     */
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }),
    /**
     * 0 なら文法の課題なし（文法の残りが無い週）
     */
    grammarTarget: integer("grammar_target").notNull(),
    readingTarget: integer("reading_target").notNull(),
    /**
     * 達成で救済が増えたか（持てる数の上限で増えなかったときは false）
     */
    rescueEarned: boolean("rescue_earned").notNull().default(false),
    userId: integer("user_id").notNull(),
    vocabularyTarget: integer("vocabulary_target").notNull(),
    /**
     * 週の月曜（ユーザーのタイムゾーンでの `YYYY-MM-DD`）
     */
    weekStart: date("week_start", { mode: "string" }).notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "weekly_missions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("weekly_missions_user_id_week_start_key").on(table.userId, table.weekStart),
    check(
      "weekly_missions_targets_check",
      sql`${table.readingTarget} >= 1 AND ${table.vocabularyTarget} >= 1 AND ${table.grammarTarget} >= 0`,
    ),
    /**
     * 達成の時刻と活動のキーは両方あるか両方 NULL。未達成の行は救済が増えていない
     */
    check(
      "weekly_missions_completed_at_check",
      sql`(${table.completedAt} IS NULL) = (${table.completedActivityKey} IS NULL) AND (${table.completedAt} IS NOT NULL OR NOT ${table.rescueEarned})`,
    ),
  ],
)

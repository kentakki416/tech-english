import { sql } from "drizzle-orm"
import { check, date, foreignKey, integer, pgTable, serial, text, uniqueIndex, varchar } from "drizzle-orm/pg-core"

import { GOAL_METRICS, GOAL_TEXT_MAX_LENGTH, STUDY_DAILY_MINUTES, STUDY_WEEKDAYS, type StudyDailyMinutes } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * ユーザーの目標（1 ユーザー 1 行）。項目はどれも任意
 *
 * users の削除で cascade する（アカウント削除で目標も消すため）。
 */
export const userGoals = pgTable(
  "user_goals",
  {
    id: serial("id").primaryKey(),
    dailyMinutes: integer("daily_minutes").$type<StudyDailyMinutes>(),
    goalText: varchar("goal_text", { length: GOAL_TEXT_MAX_LENGTH }),
    /**
     * 月曜からの順で重複しない。重複は CHECK で止められないので、書く側がそろえる
     */
    studyWeekdays: text("study_weekdays", { enum: STUDY_WEEKDAYS }).array(),
    /**
     * `mode: "string"` で `YYYY-MM-DD` のまま読み書きする
     */
    targetDate: date("target_date", { mode: "string" }),
    userId: integer("user_id").notNull(),
    /**
     * api は読み書きしない。migration を流してから新しい api に替わるまでの間、前の版の api が読むので残す
     */
    weeklyMetric: text("weekly_metric", { enum: GOAL_METRICS }),
    /**
     * weeklyMetric と同じ理由で残す。passages は問題数、minutes は分
     */
    weeklyTarget: integer("weekly_target"),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "user_goals_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("user_goals_user_id_key").on(table.userId),
    check("user_goals_daily_minutes_check", sql`${table.dailyMinutes} IN (${joinSqlValues(STUDY_DAILY_MINUTES)})`),
    /**
     * 予定の曜日と分数は両方あるか両方 NULL
     */
    check("user_goals_study_schedule_pair_check", sql`(${table.studyWeekdays} IS NULL) = (${table.dailyMinutes} IS NULL)`),
    /**
     * 曜日は 1 つ以上で、STUDY_WEEKDAYS の値だけ（NULL の要素は `<@` で弾かれる）
     */
    check(
      "user_goals_study_weekdays_check",
      sql`cardinality(${table.studyWeekdays}) >= 1 AND ${table.studyWeekdays} <@ ARRAY[${joinSqlValues(STUDY_WEEKDAYS)}]::text[]`,
    ),
    check("user_goals_weekly_metric_check", sql`${table.weeklyMetric} IN (${joinSqlValues(GOAL_METRICS)})`),
    /**
     * 週の目標の指標と値は両方あるか両方 NULL
     */
    check("user_goals_weekly_pair_check", sql`(${table.weeklyMetric} IS NULL) = (${table.weeklyTarget} IS NULL)`),
    check("user_goals_weekly_target_check", sql`${table.weeklyTarget} >= 1`),
  ],
)

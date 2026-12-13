import { sql } from "drizzle-orm"
import { boolean, check, date, foreignKey, index, integer, jsonb, pgTable, serial, smallint, text, uniqueIndex, uuid } from "drizzle-orm/pg-core"

import { GRAMMAR_ACTIVITY_KINDS, GRAMMAR_MAX_ACTIVITY_SECONDS, type GrammarActivityAnswerValue } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * 文法の活動の 1 件（答え・節の完了を押した・章末テストの採点）。学習記録の日付と時間、冪等、節の完了の判定、章末テストの最高点、XP の元。
 * 節・設問の中身は @repo/grammar-content にあり、section_key・exercise_key は外部キーの無い文字列（キーを変えない約束で整合を保つ）
 *
 * users の削除で cascade する（アカウント削除で学習の記録も消すため）
 */
export const grammarActivities = pgTable(
  "grammar_activities",
  {
    id: serial("id").primaryKey(),
    /**
     * クライアントの申告を 0〜GRAMMAR_MAX_ACTIVITY_SECONDS に切り詰めた値
     */
    activeSeconds: smallint("active_seconds").notNull(),
    /**
     * answer は 1 問の答え、test は全問の答えと答えた時点の正誤
     */
    answer: jsonb("answer").$type<GrammarActivityAnswerValue>(),
    /**
     * クライアントが作る UUID。通信のやり直しで同じ活動を 2 回記録しない
     */
    clientActivityId: uuid("client_activity_id").notNull(),
    correctCount: smallint("correct_count"),
    exerciseCount: smallint("exercise_count"),
    exerciseKey: text("exercise_key"),
    /**
     * 答えた時点の正誤。後で正解を直しても変えない
     */
    isCorrect: boolean("is_correct"),
    kind: text("kind", { enum: GRAMMAR_ACTIVITY_KINDS }).notNull(),
    sectionKey: text("section_key").notNull(),
    /**
     * 活動の時点の users.timezone での日付。学習記録の日付はこの列で決まる
     */
    studyDate: date("study_date", { mode: "string" }).notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "grammar_activities_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("grammar_activities_user_id_client_activity_id_key").on(table.userId, table.clientActivityId),
    index("grammar_activities_user_id_study_date_idx").on(table.userId, table.studyDate),
    index("grammar_activities_user_id_section_key_idx").on(table.userId, table.sectionKey),
    index("grammar_activities_user_id_created_at_idx").on(table.userId, table.createdAt),
    /**
     * admin のダッシュボード：期間内に文法を学んだユーザー（user_id が先頭の索引では created_at の範囲を引けない）
     */
    index("grammar_activities_created_at_idx").on(table.createdAt),
    check("grammar_activities_kind_check", sql`${table.kind} IN (${joinSqlValues(GRAMMAR_ACTIVITY_KINDS)})`),
    /**
     * kind ごとに持つ列を決める
     */
    check(
      "grammar_activities_shape_check",
      sql`(${table.kind} = 'answer' AND ${table.exerciseKey} IS NOT NULL AND ${table.answer} IS NOT NULL AND ${table.isCorrect} IS NOT NULL AND ${table.correctCount} IS NULL AND ${table.exerciseCount} IS NULL)
        OR (${table.kind} = 'complete' AND ${table.exerciseKey} IS NULL AND ${table.answer} IS NULL AND ${table.isCorrect} IS NULL AND ${table.correctCount} IS NULL AND ${table.exerciseCount} IS NULL)
        OR (${table.kind} = 'test' AND ${table.exerciseKey} IS NULL AND ${table.answer} IS NOT NULL AND ${table.isCorrect} IS NULL AND ${table.correctCount} IS NOT NULL AND ${table.exerciseCount} IS NOT NULL)`,
    ),
    check("grammar_activities_active_seconds_check", sql`${table.activeSeconds} BETWEEN 0 AND ${GRAMMAR_MAX_ACTIVITY_SECONDS}`),
    check(
      "grammar_activities_test_count_check",
      sql`${table.correctCount} IS NULL OR ${table.correctCount} BETWEEN 0 AND ${table.exerciseCount}`,
    ),
  ],
)

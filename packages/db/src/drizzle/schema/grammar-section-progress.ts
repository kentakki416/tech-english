import { sql } from "drizzle-orm"
import { check, date, foreignKey, integer, pgTable, serial, smallint, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

/**
 * ユーザー × 節（章末テストは {章のキー}.test）の進み。最初の答えで行を作り（途中）、完了で completed_* を埋める。一覧と目次の印、XP の元
 *
 * users の削除で cascade する（アカウント削除で学習の記録も消すため）
 */
export const grammarSectionProgress = pgTable(
  "grammar_section_progress",
  {
    id: serial("id").primaryKey(),
    /**
     * 完了させた grammar_activities の行。外部キーを張らない（両方とも users から cascade で消えるので、張っても守るものが無い）。
     * 報酬でこの活動が完了させたかを見る
     */
    completedActivityId: integer("completed_activity_id"),
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }),
    completedStudyDate: date("completed_study_date", { mode: "string" }),
    /**
     * 節は 1 回目に正解した設問の数（完了の時点で固定）、章末テストは最高点
     */
    correctCount: smallint("correct_count"),
    /**
     * その時点の中身の設問の数（中身が変わっても記録した時点の分母が分かる）
     */
    exerciseCount: smallint("exercise_count").notNull(),
    sectionKey: text("section_key").notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "grammar_section_progress_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("grammar_section_progress_user_id_section_key_key").on(table.userId, table.sectionKey),
    check(
      "grammar_section_progress_completion_check",
      sql`(${table.completedAt} IS NULL) = (${table.completedStudyDate} IS NULL)
        AND (${table.completedAt} IS NULL) = (${table.completedActivityId} IS NULL)
        AND (${table.completedAt} IS NULL) = (${table.correctCount} IS NULL)`,
    ),
    check(
      "grammar_section_progress_correct_count_check",
      sql`${table.correctCount} IS NULL OR ${table.correctCount} BETWEEN 0 AND ${table.exerciseCount}`,
    ),
  ],
)

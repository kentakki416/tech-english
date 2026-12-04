import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PATH_TILE_KINDS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * 学習パスの埋まったマス（1 マス 1 行）。まだのマスは行を持たない
 *
 * users の削除で cascade する（アカウント削除で進み具合も消すため）。
 * reading_attempt_id・vocabulary_review_id には外部キーを張らない。ソースの削除（admin）で挑戦の行が物理削除されても、
 * マスは埋まったまま残したい（キャラクターを後ろに戻さない）。ON DELETE SET NULL にすると、
 * users の子孫を参照する外部キーはすべて CASCADE という決まりから外れる
 */
export const learningPathCompletions = pgTable(
  "learning_path_completions",
  {
    id: serial("id").primaryKey(),
    /**
     * ジャンプの演出を見せた時刻。NULL のマスが演出待ち
     */
    celebratedAt: timestamp("celebrated_at", { mode: "date", precision: 3 }),
    /**
     * 活動の時刻（アプリの now）。自動で埋めた単語のマスは、その前のマスを埋めた活動と同じ時刻
     */
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }).notNull(),
    /**
     * 読解のマスを埋めた挑戦
     */
    readingAttemptId: integer("reading_attempt_id"),
    /**
     * 学習パスの定義（@repo/domain の LEARNING_PATH_UNITS）のマスのキー
     */
    tileKey: text("tile_key").notNull(),
    tileKind: text("tile_kind", { enum: PATH_TILE_KINDS }).notNull(),
    userId: integer("user_id").notNull(),
    /**
     * 単語のマスを埋めた答え。今日の分が 0 枚で自動で埋めた単語のマスは NULL
     */
    vocabularyReviewId: integer("vocabulary_review_id"),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "learning_path_completions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    /**
     * 同じマスを 2 回埋めない（同じ完了で 2 回演出待ちにしない）
     */
    uniqueIndex("learning_path_completions_user_id_tile_key_key").on(table.userId, table.tileKey),
    /**
     * 1 つの活動で埋めるマスは 1 つ
     */
    uniqueIndex("learning_path_completions_reading_attempt_id_key")
      .on(table.readingAttemptId)
      .where(sql`${table.readingAttemptId} IS NOT NULL`),
    uniqueIndex("learning_path_completions_vocabulary_review_id_key")
      .on(table.vocabularyReviewId)
      .where(sql`${table.vocabularyReviewId} IS NOT NULL`),
    check("learning_path_completions_tile_kind_check", sql`${table.tileKind} IN (${joinSqlValues(PATH_TILE_KINDS)})`),
    /**
     * 挑戦は読解のマスだけ、答えは単語のマスだけが持つ（両方は持たない）
     */
    check(
      "learning_path_completions_activity_check",
      sql`(${table.readingAttemptId} IS NULL OR ${table.tileKind} = 'reading') AND (${table.vocabularyReviewId} IS NULL OR ${table.tileKind} = 'vocabulary')`,
    ),
  ],
)

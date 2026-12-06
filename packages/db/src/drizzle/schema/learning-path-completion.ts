import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PATH_TILE_KINDS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * 学習パスの埋まったマス（1 マス 1 行）。まだのマスは行を持たない
 *
 * users の削除で cascade する（アカウント削除で進み具合も消すため）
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
     * 活動の created_at（アプリが決めた時刻）
     */
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }).notNull(),
    /**
     * 文法のマスを埋めた活動（節の完了・章末テストの採点）。外部キーを張らない（両方とも users から cascade で消えるので、張っても守るものが無い）。
     * 先に完了した節で自動で埋めたマスは NULL
     */
    grammarActivityId: integer("grammar_activity_id"),
    tileKey: text("tile_key").notNull(),
    tileKind: text("tile_kind", { enum: PATH_TILE_KINDS }).notNull(),
    userId: integer("user_id").notNull(),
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
    uniqueIndex("learning_path_completions_grammar_activity_id_key")
      .on(table.grammarActivityId)
      .where(sql`${table.grammarActivityId} IS NOT NULL`),
    check("learning_path_completions_tile_kind_check", sql`${table.tileKind} IN (${joinSqlValues(PATH_TILE_KINDS)})`),
  ],
)

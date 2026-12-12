import { sql } from "drizzle-orm"
import { check, integer, pgTable, serial, smallint, text, uniqueIndex } from "drizzle-orm/pg-core"

import { GRAMMAR_EXAMPLE_SOURCES, PASSAGE_DIFFICULTIES, type PassageDifficulty, VOCABULARY_PARTS_OF_SPEECH } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"

/**
 * 単語帳の最初の束（問題を解く前から出す単語）。1 見出し語 1 行。
 * 正本は `@repo/starter-vocabulary` の教材で、cron の import:starter-vocabulary が教材に合わせて足し・直し・消す。
 * ユーザーに紐づかないので、アカウント削除の cascade の対象外
 */
export const starterVocabularyEntries = pgTable(
  "starter_vocabulary_entries",
  {
    id: serial("id").primaryKey(),
    /**
     * 分野のキー（教材のファイルの分野）
     */
    category: text("category").notNull(),
    /**
     * 例文の出典。自作の例文は「自作」
     */
    citation: text("citation").notNull(),
    difficulty: smallint("difficulty").$type<PassageDifficulty>().notNull(),
    /**
     * 見出し語（vocabulary_cards.lemma と同じ正規化）
     */
    lemma: text("lemma").notNull(),
    /**
     * 例文での意味
     */
    meaningJa: text("meaning_ja").notNull(),
    noteJa: text("note_ja"),
    partOfSpeech: text("part_of_speech", { enum: VOCABULARY_PARTS_OF_SPEECH }).notNull(),
    /**
     * 新しい単語として出す順（0 から）。取り込みのたびに教材の順で振り直す
     */
    position: integer("position").notNull(),
    sentence: text("sentence").notNull(),
    sentenceJa: text("sentence_ja").notNull(),
    /**
     * 例文がどんな文書の文の形か（文法の例文と同じ種類）
     */
    source: text("source", { enum: GRAMMAR_EXAMPLE_SOURCES }).notNull(),
    /**
     * 例文の中の見出し語の表記
     */
    surface: text("surface").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("starter_vocabulary_entries_lemma_key").on(table.lemma),
    /**
     * word_audios.lemma と同じ正規化（前後の空白なし・小文字・1〜200 文字）。発音の音声をこの見出し語のまま作るため
     */
    check(
      "starter_vocabulary_entries_lemma_check",
      sql`${table.lemma} = lower(btrim(${table.lemma})) AND char_length(${table.lemma}) BETWEEN 1 AND 200`,
    ),
    check("starter_vocabulary_entries_difficulty_check", sql`${table.difficulty} IN (${joinSqlValues(PASSAGE_DIFFICULTIES)})`),
    check(
      "starter_vocabulary_entries_part_of_speech_check",
      sql`${table.partOfSpeech} IN (${joinSqlValues(VOCABULARY_PARTS_OF_SPEECH)})`,
    ),
    check("starter_vocabulary_entries_source_check", sql`${table.source} IN (${joinSqlValues(GRAMMAR_EXAMPLE_SOURCES)})`),
    check("starter_vocabulary_entries_position_check", sql`${table.position} >= 0`),
  ],
)

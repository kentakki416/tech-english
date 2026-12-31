import { z } from "zod"

import {
  isPassageDifficulty,
  normalizeVocabularyLemma,
  STARTER_VOCABULARY_SOURCES,
  STARTER_VOCABULARY_STATUSES,
  VOCABULARY_PARTS_OF_SPEECH,
} from "@repo/domain"

const CATEGORY_PATTERN = /^[a-z0-9-]+$/

/**
 * 英小文字・数字で始まり、英小文字・数字・ピリオド（e.g.）で終わる。間に空白・ピリオド・アポストロフィ・ハイフンを挟める
 */
const LEMMA_PATTERN = /^[a-z0-9](?:[a-z0-9.'-]| (?! ))*[a-z0-9.]$/

/**
 * ひらがな・カタカナと CJK 統合漢字（拡張 A を含む）
 */
const JAPANESE_PATTERN = /[぀-ヿ㐀-鿿]/

/**
 * 文の終わりの記号（. ? !）で終わる。記号の後ろに閉じ括弧・引用符・バッククォートが 1 つあってもよい
 */
const SENTENCE_END_PATTERN = /[.?!][)"'`]?$/

/**
 * word_audios テーブルの lemma カラムの CHECK 制約と同じ（発音の音声を作れる長さ）
 */
const LEMMA_MAX_LENGTH = 200

/**
 * バッククォートの数が偶数（インラインコードが閉じている）かを判定する
 */
export const hasBalancedBackquotes = (value: string): boolean => (value.match(/`/g)?.length ?? 0) % 2 === 0

const text = z
  .string()
  .min(1)
  .refine((value) => value === value.trim(), "前後に空白がある")

const japaneseText = text.refine((value) => JAPANESE_PATTERN.test(value), "日本語が無い")

export const starterVocabularyEntrySchema = z
  .object({
    citation: text,
    difficulty: z.number().int().refine(isPassageDifficulty, "1 / 2 / 3 のどれか"),
    lemma: text
      .refine((value) => value.length <= LEMMA_MAX_LENGTH, `${LEMMA_MAX_LENGTH} 文字まで`)
      .refine((value) => value === normalizeVocabularyLemma(value), "小文字にする（vocabulary_cards の lemma カラムと同じ形）")
      .refine((value) => LEMMA_PATTERN.test(value), "英小文字・数字・空白 1 つ・ピリオド・アポストロフィ・ハイフンだけにする"),
    meaning_ja: japaneseText,
    note_ja: japaneseText.nullable(),
    part_of_speech: z.enum(VOCABULARY_PARTS_OF_SPEECH),
    sentence: text
      .refine((value) => !JAPANESE_PATTERN.test(value), "日本語が入っている")
      .refine(hasBalancedBackquotes, "バッククォートが閉じていない")
      .refine((value) => SENTENCE_END_PATTERN.test(value), "文の終わり（. ? !）で終わっていない"),
    sentence_ja: japaneseText.refine(hasBalancedBackquotes, "バッククォートが閉じていない"),
    source: z.enum(STARTER_VOCABULARY_SOURCES),
    surface: text,
  })
  .strict()

export type StarterVocabularyEntryInput = z.infer<typeof starterVocabularyEntrySchema>

/**
 * 分野のファイル。entries の中は語ごとに starterVocabularyEntrySchema で検査する（エラーの場所に見出し語を付けるため）
 */
export const starterVocabularyFileSchema = z
  .object({
    category: z.string().regex(CATEGORY_PATTERN),
    description_ja: japaneseText,
    entries: z.array(z.unknown()).min(1),
    status: z.enum(STARTER_VOCABULARY_STATUSES),
    title_ja: japaneseText,
  })
  .strict()

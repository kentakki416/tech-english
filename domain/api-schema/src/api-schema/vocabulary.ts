import { z } from "zod"

import { VOCABULARY_GRADES, VOCABULARY_MASTERED_STAGE, VOCABULARY_MEANING_SOURCES, VOCABULARY_WORD_STATUSES } from "@repo/domain"

import { learningActivityRewardsSchema } from "./learning-activity"

// ========================================================
// GET /api/vocabulary/summary - 単語帳のトップの数
// ========================================================

/**
 * 単語帳のトップのレスポンススキーマ。next_due_date は今日より後で一番近い、次に復習のカードが出る日（無ければ null）
 */
export const getVocabularySummaryResponseSchema = z.object({
  due_count: z.number().int().min(0),
  learning_count: z.number().int().min(0),
  mastered_count: z.number().int().min(0),
  /**
   * まだ出ていない（カードの無い）新しい単語の全部の数。1 日の上限で切らない
   */
  new_count: z.number().int().min(0),
  next_due_date: z.string().nullable(),
  /**
   * 今日出す新しい単語の数。new_count を 1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）の残りまでにした数で、今日の分はこれと due_count で数える
   */
  today_new_count: z.number().int().min(0),
})

export type GetVocabularySummaryResponse = z.infer<typeof getVocabularySummaryResponseSchema>

// ========================================================
// GET /api/vocabulary/session - 1 回分のカード
// ========================================================

/**
 * 1 回分のカードのレスポンススキーマ（最大 VOCABULARY_SESSION_SIZE 枚。今日の復習 → 新しい単語の順）
 */
export const getVocabularySessionResponseSchema = z.object({
  cards: z.array(
    z.object({
      /**
       * 最初の束の例文の出典（自作の例文は「自作」）。問題の本文の 1 文のカードは null（passage が出どころ）
       */
      citation: z.string().nullable(),
      /**
       * 正規化した見出し語（小文字）。答えの保存でそのまま送る
       */
      lemma: z.string(),
      meaning_ja: z.string(),
      /**
       * glossary は用語集の文脈での意味、dictionary は英和辞書の意味、starter は最初の束（問題を解く前から出す単語）の例文での意味
       */
      meaning_source: z.enum(VOCABULARY_MEANING_SOURCES),
      note_ja: z.string().nullable(),
      part_of_speech: z.string().nullable(),
      /**
       * 単語に出会った問題。最初の束の単語は null
       */
      passage: z.object({ id: z.number().int(), title: z.string() }).nullable(),
      /**
       * 発音の音声。word_url は見出し語の mp3（まだ作っていなければ null）。
       * sentence は元の問題の読み上げの音声の、カードの 1 文の区間 [start_ms, end_ms]（音声ができていない・区間が求まらない・最初の束の単語なら null）
       */
      pronunciation: z.object({
        sentence: z.object({ end_ms: z.number().int().min(0), start_ms: z.number().int().min(0), url: z.string().url() }).nullable(),
        word_url: z.string().url().nullable(),
      }),
      /**
       * 単語を含む本文の 1 文か、最初の束の例文（インラインコードのバッククォートは残す）。highlight_* は文の中での単語の位置 [start, end)。見つからなければ null
       */
      sentence: z
        .object({ highlight_end: z.number().int(), highlight_start: z.number().int(), text: z.string() })
        .nullable(),
      /**
       * 答える前の段階（0〜3）。新しい単語は null
       */
      stage: z.number().int().min(0).max(3).nullable(),
      /**
       * 本文中（最初の束は例文の中）の表記
       */
      surface: z.string(),
    }),
  ),
  /**
   * この 1 回分を答え終えた後に、今日まだ出せる枚数（今日の復習と新しい単語のうち、この 1 回分に入らなかったもの）。
   * 新しい単語は 1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）の残りまでしか数えない
   */
  remaining_count: z.number().int().min(0),
  /**
   * users.timezone での今日（YYYY-MM-DD）
   */
  today: z.string(),
})

export type GetVocabularySessionResponse = z.infer<typeof getVocabularySessionResponseSchema>

// ========================================================
// POST /api/vocabulary/review - 1 枚の答えの保存
// ========================================================

/**
 * 1 枚の答えの保存のリクエストスキーマ。active_seconds は上限を超えてもサーバーが切り詰めるので 400 にしない
 */
export const reviewVocabularyCardRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  /**
   * クライアントが作る UUID。通信のやり直しで同じ答えを送り直すときは同じ値を使う
   */
  client_review_id: z.string().uuid(),
  grade: z.enum(VOCABULARY_GRADES),
  /**
   * GET /api/vocabulary/session の lemma をそのまま送る
   */
  lemma: z.string().trim().min(1).max(200),
})

export type ReviewVocabularyCardRequest = z.infer<typeof reviewVocabularyCardRequestSchema>

/**
 * 1 枚の答えの保存のレスポンススキーマ（答えた後のカードの状態）。due_date は覚えた単語なら null
 */
export const reviewVocabularyCardResponseSchema = z.object({
  due_date: z.string().nullable(),
  lemma: z.string(),
  rewards: learningActivityRewardsSchema,
  stage: z.number().int().min(0).max(4),
})

export type ReviewVocabularyCardResponse = z.infer<typeof reviewVocabularyCardResponseSchema>

// ========================================================
// GET /api/vocabulary/words - 単語の一覧
// ========================================================

/**
 * 単語の一覧のクエリ文字列スキーマ。並び順は見出し語の昇順（バイト順）
 */
export const getVocabularyWordsQueryStringSchema = z.object({
  /**
   * 前のページの next_cursor（前のページの最後の見出し語）
   */
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  /**
   * new はまだ出ていない単語、learning は復習中の単語、mastered は覚えた単語
   */
  status: z.enum(VOCABULARY_WORD_STATUSES),
})

export type GetVocabularyWordsQueryString = z.infer<typeof getVocabularyWordsQueryStringSchema>

/**
 * 単語の一覧の 1 語のスキーマ
 */
export const vocabularyWordSchema = z.object({
  /**
   * 最初の束の例文の出典（自作の例文は「自作」）。問題の本文の 1 文は null（passage が出どころ）
   */
  citation: z.string().nullable(),
  /**
   * 次に復習に出す日（YYYY-MM-DD）。まだ出ていない単語と覚えた単語は null
   */
  due_date: z.string().nullable(),
  /**
   * 正規化した見出し語（小文字）
   */
  lemma: z.string(),
  meaning_ja: z.string(),
  /**
   * glossary は用語集の文脈での意味、dictionary は英和辞書の意味、starter は最初の束の例文での意味
   */
  meaning_source: z.enum(VOCABULARY_MEANING_SOURCES),
  note_ja: z.string().nullable(),
  part_of_speech: z.string().nullable(),
  /**
   * 単語に出会った問題。最初の束の単語は null
   */
  passage: z.object({ id: z.number().int(), title: z.string() }).nullable(),
  /**
   * 単語を含む本文の 1 文か、最初の束の例文（インラインコードのバッククォートは残す）。highlight_* は文の中での単語の位置 [start, end)。見つからなければ null
   */
  sentence: z
    .object({ highlight_end: z.number().int(), highlight_start: z.number().int(), text: z.string() })
    .nullable(),
  /**
   * カードの段階（0〜4。4 は覚えた単語）。まだ出ていない単語は null
   */
  stage: z.number().int().min(0).max(VOCABULARY_MASTERED_STAGE).nullable(),
  /**
   * 本文中（最初の束は例文の中）の表記
   */
  surface: z.string(),
})

export type VocabularyWordResponse = z.infer<typeof vocabularyWordSchema>

/**
 * 単語の一覧のレスポンススキーマ。続きが無ければ next_cursor は null
 */
export const getVocabularyWordsResponseSchema = z.object({
  next_cursor: z.string().nullable(),
  words: z.array(vocabularyWordSchema),
})

export type GetVocabularyWordsResponse = z.infer<typeof getVocabularyWordsResponseSchema>

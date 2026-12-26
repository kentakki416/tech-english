import { z } from "zod"

import { PLAN_LIMIT_ERROR_CODES, VOCABULARY_GRADES, VOCABULARY_MASTERED_STAGE, VOCABULARY_MEANING_SOURCES, VOCABULARY_WORD_STATUSES } from "@repo/domain"

import { errorDetailSchema } from "./common"
import { learningActivityRewardsSchema } from "./learning-activity"

// ========================================================
// GET /api/vocabulary/summary - 単語帳のトップの数
// ========================================================

/**
 * 単語帳のトップのレスポンススキーマ。next_due_date は今日より後で一番近い、次に復習のカードが出る日（無ければ null）
 */
export const getVocabularySummaryResponseSchema = z.object({
  /**
   * Free の上限で今日の単語帳を止めているもの（止めていなければ null。limit はその上限）。
   * vocabulary_cards はカードが上限に達し、新しい単語をカードにできない（まだ出ていない単語が無くても入る）。
   * vocabulary_daily_reviews は今日答えた復習が上限に達し、残った今日の復習を明日に回した
   */
  blocking_limits: z.object({
    vocabulary_cards: z.object({ limit: z.number().int() }).nullable(),
    vocabulary_daily_reviews: z.object({ limit: z.number().int() }).nullable(),
  }),
  /**
   * 今日の復習（次に出す日が今日以前のカード）の全部の数。1 日の復習の上限で切らない
   */
  due_count: z.number().int().min(0),
  learning_count: z.number().int().min(0),
  mastered_count: z.number().int().min(0),
  /**
   * まだ出ていない（カードの無い）新しい単語の全部の数。1 日の上限で切らない
   */
  new_count: z.number().int().min(0),
  /**
   * 今日の新しい単語を 1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）まで出し終え、まだ出ていない単語が明日また出るか。
   * Free のカードの数の上限で止めている日は、明日も出ないので false
   */
  new_words_resume_tomorrow: z.boolean(),
  next_due_date: z.string().nullable(),
  /**
   * 今日出す新しい単語の数。new_count を、1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）の残りと、Free のカードの数の上限（PLAN_LIMITS.vocabularyCards）の残りまでにした数
   */
  today_new_count: z.number().int().min(0),
  /**
   * 今日出す復習の数。due_count を Free の 1 日の復習の上限（PLAN_LIMITS.vocabularyDailyReviews）の残りまでにした数で、今日の分はこれと today_new_count で数える
   */
  today_review_count: z.number().int().min(0),
  /**
   * 単語帳の上限と使った数と上限までの残り（limit と remaining の null は上限なし。remaining は使った数が上限を超えていても 0）。
   * vocabulary_cards の used はカードの数（覚えた単語は数えない）、vocabulary_daily_reviews の used は今日（ユーザーのタイムゾーン）答えた復習の数
   * （新しい単語への初めての答えは数えない）で、どちらも Pro でも数える
   */
  usage: z.object({
    vocabulary_cards: z.object({ limit: z.number().int().nullable(), remaining: z.number().int().min(0).nullable(), used: z.number().int().min(0) }),
    vocabulary_daily_reviews: z.object({ limit: z.number().int().nullable(), remaining: z.number().int().min(0).nullable(), used: z.number().int().min(0) }),
  }),
})

export type GetVocabularySummaryResponse = z.infer<typeof getVocabularySummaryResponseSchema>

// ========================================================
// 共通: 単語の中身（1 回分のカードと単語の一覧）
// ========================================================

/**
 * 単語 1 語の中身（意味・品詞・出会った問題・1 文）のスキーマ
 */
const vocabularyWordContentSchema = z.object({
  /**
   * 最初の束の例文の出典（自作の例文は「自作」）。問題の本文の 1 文は null（passage が出どころ）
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
   * 単語を含む本文の 1 文か、最初の束の例文（インラインコードのバッククォートは残す）。highlight_* は文の中での単語の位置 [start, end)。見つからなければ null
   */
  sentence: z
    .object({ highlight_end: z.number().int(), highlight_start: z.number().int(), text: z.string() })
    .nullable(),
  /**
   * 短い意味。英和辞書の意味は、記号を外して前から数個の語義の訳語を 1 つずつ並べたもの（技術の文脈の訳を決めた語はその訳）。用語集と最初の束の意味は meaning_ja と同じ
   */
  short_meaning_ja: z.string(),
  /**
   * 本文中（最初の束は例文の中）の表記
   */
  surface: z.string(),
})

// ========================================================
// GET /api/vocabulary/session - 1 回分のカード
// ========================================================

/**
 * 1 回分のカードのレスポンススキーマ（最大 VOCABULARY_SESSION_SIZE 枚。今日の復習 → 新しい単語の順）
 */
export const getVocabularySessionResponseSchema = z.object({
  cards: z.array(
    vocabularyWordContentSchema.extend({
      /**
       * 発音の音声。word_url は見出し語の mp3（まだ作っていなければ null）。
       * sentence は元の問題の読み上げの音声の、カードの 1 文の区間 [start_ms, end_ms]（音声ができていない・区間が求まらない・最初の束の単語なら null）
       */
      pronunciation: z.object({
        sentence: z.object({ end_ms: z.number().int().min(0), start_ms: z.number().int().min(0), url: z.string().url() }).nullable(),
        word_url: z.string().url().nullable(),
      }),
      /**
       * 答える前の段階（0〜3）。新しい単語は null
       */
      stage: z.number().int().min(0).max(3).nullable(),
    }),
  ),
  /**
   * この 1 回分を答え終えた後に、今日まだ出せる枚数（今日の復習と新しい単語のうち、この 1 回分に入らなかったもの）。
   * summary の today_review_count・today_new_count と同じく、上限の残りまでしか数えない（1 回分のカードも上限の残りまでしか出さない）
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

/**
 * 答えの保存で Free の単語帳の上限に当たったとき（403）のエラーの details[0]。
 * vocabulary_card_limit はカードの数の上限（新しい単語に初めて答えたとき）で、meta の limit は上限の枚数。
 * vocabulary_daily_review_limit は 1 日の復習の上限で、meta の limit は 1 日の上限、resets_at は数え直す時刻（ユーザーのタイムゾーンの次の日の始まり。ISO 8601）
 */
export const reviewVocabularyCardLimitErrorDetailSchema = z.discriminatedUnion("code", [
  errorDetailSchema.extend({
    code: z.literal(PLAN_LIMIT_ERROR_CODES.vocabularyCards),
    meta: z.object({ limit: z.number().int() }),
  }),
  errorDetailSchema.extend({
    code: z.literal(PLAN_LIMIT_ERROR_CODES.vocabularyDailyReviews),
    meta: z.object({ limit: z.number().int(), resets_at: z.string() }),
  }),
])

export type ReviewVocabularyCardLimitErrorDetail = z.infer<typeof reviewVocabularyCardLimitErrorDetailSchema>

// ========================================================
// GET /api/vocabulary/words - 単語の一覧
// ========================================================

/**
 * 単語の一覧の q（見出し語の始まり）の長さの上限（前後の空白を除いた文字数）
 */
export const VOCABULARY_WORD_SEARCH_QUERY_MAX_LENGTH = 200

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
   * 見出し語の始まり（前方一致。大文字小文字を区別しない）。指定すると、区分と cursor の条件に加えて、この文字で始まる見出し語だけを返す
   */
  q: z.string().trim().min(1).max(VOCABULARY_WORD_SEARCH_QUERY_MAX_LENGTH).optional(),
  /**
   * new はまだ出ていない単語、learning は復習中の単語、mastered は覚えた単語
   */
  status: z.enum(VOCABULARY_WORD_STATUSES),
})

export type GetVocabularyWordsQueryString = z.infer<typeof getVocabularyWordsQueryStringSchema>

/**
 * 単語の一覧の 1 語のスキーマ
 */
export const vocabularyWordSchema = vocabularyWordContentSchema.extend({
  /**
   * 次に復習に出す日（YYYY-MM-DD）。まだ出ていない単語と覚えた単語は null
   */
  due_date: z.string().nullable(),
  /**
   * カードの段階（0〜4。4 は覚えた単語）。まだ出ていない単語は null
   */
  stage: z.number().int().min(0).max(VOCABULARY_MASTERED_STAGE).nullable(),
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

import {
  errorResponseSchema,
  type GetVocabularySummaryResponse,
  type ReviewVocabularyCardLimitErrorDetail,
  reviewVocabularyCardLimitErrorDetailSchema,
} from "@repo/api-schema"

import { type ProUpsell, VOCABULARY_CARD_LIMIT_UPSELL, VOCABULARY_DAILY_REVIEW_LIMIT_UPSELL } from "@/features/plan/pro-upsell"

export type VocabularyBlockingLimits = GetVocabularySummaryResponse["blocking_limits"]

/**
 * Free の上限で何も止めていないときの blocking_limits
 */
export const NO_BLOCKING_VOCABULARY_LIMITS: VocabularyBlockingLimits = { vocabulary_cards: null, vocabulary_daily_reviews: null }

/**
 * Free の単語帳の上限に当たったときの案内の見出しと文
 */
export type VocabularyLimitNoticeContent = { heading: string; message: string }

/**
 * 1 日の復習の上限（limit 枚）の案内を作る
 */
const buildDailyReviewLimitNotice = (limit: number): VocabularyLimitNoticeContent => ({
  heading: `今日の復習は ${limit} 枚まで`,
  message: `明日また ${limit} 枚復習できます。`,
})

/**
 * カードの数の上限（limit 枚）の案内を作る
 */
const buildCardLimitNotice = (limit: number): VocabularyLimitNoticeContent => ({
  heading: `単語帳のカードは ${limit} 枚まで`,
  /**
   * 行き止まりに読めないよう、定着した単語は数えず、復習の間隔の終わりまで覚えると空きができることを伝える。
   * 1 回分の「覚えた」を押すだけで空くと読めないよう「続けて」と言い、1 日の復習の上限と同じ日にも出るので「今日」とは言わない
   */
  message: "定着した単語は数えません。復習を続けて単語が定着すると、新しい単語を増やせます。",
})

/**
 * api が返した、Free の上限で今日の単語帳を止めているもの（blockingLimits）の案内を、出す順（1 日の復習の上限・カードの数の上限）に並べて返す
 */
export const buildVocabularyLimitNotices = (blockingLimits: VocabularyBlockingLimits): VocabularyLimitNoticeContent[] => [
  blockingLimits.vocabulary_daily_reviews && buildDailyReviewLimitNotice(blockingLimits.vocabulary_daily_reviews.limit),
  blockingLimits.vocabulary_cards && buildCardLimitNotice(blockingLimits.vocabulary_cards.limit),
].filter((notice): notice is VocabularyLimitNoticeContent => notice !== null)

/**
 * 単語帳の上限の案内に添える Pro の案内を、api が返した Free の上限で止めているもの（blockingLimits）から選ぶ。何も止めていなければ null。
 * 両方で止めていればカードの数の上限を選ぶ
 */
export const findVocabularyLimitUpsell = (blockingLimits: VocabularyBlockingLimits): ProUpsell | null => {
  /**
   * 1 日の復習の上限は明日に戻るが、カードの数の上限は単語が定着するまで続くので、こちらを伝える
   */
  if (blockingLimits.vocabulary_cards) return VOCABULARY_CARD_LIMIT_UPSELL
  if (blockingLimits.vocabulary_daily_reviews) return VOCABULARY_DAILY_REVIEW_LIMIT_UPSELL
  return null
}

/**
 * 単語帳の今日の分が終わった画面に、次の復習の日（今日より後で一番近い日）を出すかを決める。1 日の復習の上限で今日の復習を明日に回した日は false
 */
export const shouldShowNextDueDate = (blockingLimits: VocabularyBlockingLimits): boolean =>
  /**
   * 回した復習は明日出る（上限の案内で伝える）ので、それより後の次の復習の日を出すと食い違う
   */
  blockingLimits.vocabulary_daily_reviews === null

/**
 * 上限までの残り（remaining。null は上限なし）から「{label} あと N 枚」を作る。上限が無い（Pro）か、残りが無ければ null
 */
const formatRemaining = (label: string, remaining: number | null): string | null =>
  remaining === null || remaining === 0 ? null : `${label} あと ${remaining} 枚`

/**
 * Free の残りの数（今日まだ答えられる復習と、まだ作れるカード）の 1 行（「Free プランの残り：今日の復習 あと N 枚・カード あと N 枚」）を、
 * 折り返してよい区切りごとに分けて返す。つなぐと 1 行の文になる。上限の無い Pro と、残りが無いもの（上限に当たったことは案内で伝える）は出さず、
 * どちらも出さなければ空の配列
 */
export const listVocabularyRemainingSegments = ({ usage }: Pick<GetVocabularySummaryResponse, "usage">): string[] => {
  const parts = [
    formatRemaining("今日の復習", usage.vocabulary_daily_reviews.remaining),
    formatRemaining("カード", usage.vocabulary_cards.remaining),
  ].filter((part): part is string => part !== null)
  if (parts.length === 0) return []
  /**
   * 「・」が行頭に来ないよう、区切りの「・」は前の部分の末尾に付ける
   */
  return ["Free プランの残り：", ...parts.map((part, index) => (index < parts.length - 1 ? `${part}・` : part))]
}

/**
 * 答えの保存の 403 の本文（body）から、Free の単語帳の上限に当たったことの details[0] を取り出す。上限でない 403 と、読めない本文は null
 */
export const findReviewLimitDetail = (body: unknown): ReviewVocabularyCardLimitErrorDetail | null => {
  const parsedBody = errorResponseSchema.safeParse(body)
  if (!parsedBody.success) return null
  const parsedDetail = reviewVocabularyCardLimitErrorDetailSchema.safeParse(parsedBody.data.details?.[0])
  return parsedDetail.success ? parsedDetail.data : null
}

/**
 * 答えの保存で当たった上限（api の 403 の details[0]）の案内を作る
 */
export const buildReviewLimitNotice = (detail: ReviewVocabularyCardLimitErrorDetail): VocabularyLimitNoticeContent =>
  detail.code === "vocabulary_card_limit" ? buildCardLimitNotice(detail.meta.limit) : buildDailyReviewLimitNotice(detail.meta.limit)

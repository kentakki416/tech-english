import type { GetVocabularySummaryResponse } from "@repo/api-schema"

type VocabularyUsage = GetVocabularySummaryResponse["usage"]

/**
 * Free の単語帳の上限に当たったときの案内の見出しと文
 */
export type VocabularyLimitNoticeContent = { heading: string, message: string }

/**
 * Free の単語帳の上限で今日出せないカードがあるときの案内。cards はカードの数の上限、dailyReviews は 1 日の復習の上限で、当たっていなければ null
 */
export type VocabularyLimitNotices = {
  cards: VocabularyLimitNoticeContent | null
  dailyReviews: VocabularyLimitNoticeContent | null
}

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
   * 行き止まりに読めないよう、今あるカードの復習は続けられることを伝える。1 日の復習の上限と同じ日にも出るので「今日」とは言わない
   */
  message: "新しい単語は増やせませんが、今あるカードの復習は明日以降も続けられます。",
})

/**
 * カードの数の上限（Free）に達しているか。上限の無い Pro は false
 */
export const hasReachedVocabularyCardLimit = ({ usage }: { usage: VocabularyUsage }): boolean =>
  usage.vocabulary_cards.limit !== null && usage.vocabulary_cards.used >= usage.vocabulary_cards.limit

/**
 * 単語帳の数（summary）から、Free の上限で今日出せないカードがあるときの案内を作る。
 * 上限に達していても、止めているもの（今日の復習・まだ出ていない単語）が無ければ出さない
 */
export const buildVocabularyLimitNotices = (
  summary: Pick<GetVocabularySummaryResponse, "due_count" | "new_count" | "today_review_count" | "usage">,
): VocabularyLimitNotices => {
  const { vocabulary_cards: cards, vocabulary_daily_reviews: dailyReviews } = summary.usage
  return {
    cards: cards.limit !== null && hasReachedVocabularyCardLimit(summary) && summary.new_count > 0 ? buildCardLimitNotice(cards.limit) : null,
    dailyReviews: dailyReviews.limit !== null && summary.today_review_count === 0 && summary.due_count > 0
      ? buildDailyReviewLimitNotice(dailyReviews.limit)
      : null,
  }
}

/**
 * 単語帳の今日の分が終わった画面に、次の復習の日（今日より後で一番近い日）を出すかを決める。
 * 1 日の復習の上限で今日の復習を残した日は、残した復習が明日出るので出さない
 */
export const shouldShowNextDueDate = (notices: VocabularyLimitNotices): boolean => notices.dailyReviews === null

/**
 * 案内を出す順（1 日の復習の上限・カードの数の上限）に並べ、当たっていないものを除いて返す
 */
export const listVocabularyLimitNotices = (notices: VocabularyLimitNotices): VocabularyLimitNoticeContent[] =>
  [notices.dailyReviews, notices.cards].filter((notice): notice is VocabularyLimitNoticeContent => notice !== null)

/**
 * 上限（limit）と使った数（used）から、「{label} あと N 枚」を作る。上限が無い（Pro）か、残りが無ければ null
 */
const formatRemaining = (label: string, { limit, used }: { limit: number | null, used: number }): string | null => {
  if (limit === null || used >= limit) return null
  return `${label} あと ${limit - used} 枚`
}

/**
 * Free の残りの数（今日まだ答えられる復習と、まだ作れるカード）の 1 行（「Free プランの残り：今日の復習 あと N 枚・カード あと N 枚」）を、
 * 折り返してよい区切りごとに分けて返す。つなぐと 1 行の文になる。上限の無い Pro と、残りが無いもの（上限に当たったことは案内で伝える）は出さず、
 * どちらも出さなければ空の配列
 */
export const listVocabularyRemainingSegments = ({ usage }: { usage: VocabularyUsage }): string[] => {
  const parts = [
    formatRemaining("今日の復習", usage.vocabulary_daily_reviews),
    formatRemaining("カード", usage.vocabulary_cards),
  ].filter((part): part is string => part !== null)
  if (parts.length === 0) return []
  /**
   * 「・」が行頭に来ないよう、区切りの「・」は前の部分の末尾に付ける
   */
  return ["Free プランの残り：", ...parts.map((part, index) => (index < parts.length - 1 ? `${part}・` : part))]
}

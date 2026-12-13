import { PLAN_LIMITS, PLANS } from "../const/plan"
import type { DailyNewPassageUsage, Entitlements, Plan, ReachedVocabularyLimit, ResolvedPlan, UserSubscription, VocabularyUsage } from "../types/plan"

const FREE_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: false,
  canFollowHighlight: false,
  canPlayByParagraph: false,
  canPracticeAllGrammarChapters: false,
  canSeeDetailedAnalytics: false,
  dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
  shouldShowAds: true,
  vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
  vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
}

const PRO_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: true,
  canFollowHighlight: true,
  canPlayByParagraph: true,
  canPracticeAllGrammarChapters: true,
  canSeeDetailedAnalytics: true,
  dailyNewPassageLimit: null,
  shouldShowAds: false,
  vocabularyCardLimit: null,
  vocabularyDailyReviewLimit: null,
}

/**
 * 文字列がプラン（PLANS）のどれかかを判定し、Plan に絞り込む
 */
export const isPlan = (value: string): value is Plan => (PLANS as readonly string[]).includes(value)

/**
 * plan が required 以上のプラン（PLANS の順で同じか後ろ）かを判定する
 */
export const isPlanAtLeast = (plan: Plan, required: Plan): boolean => PLANS.indexOf(plan) >= PLANS.indexOf(required)

/**
 * 購読の期間に now が入っているかを判定する。startsAt 以降で、endsAt が無いか endsAt より前なら true
 */
const isPeriodActive = (period: { endsAt: Date | null, startsAt: Date }, now: Date): boolean =>
  period.startsAt <= now && (period.endsAt === null || now < period.endsAt)

/**
 * 利用者の今のプランとその期限を決める。購読の行と全員 Pro の期間（promoProUntil の直前まで）のどちらかで Pro なら Pro、どちらでもなければ期限なしの free。
 * 両方で Pro なら、期限の遅い方（どちらかが期限なしなら期限なし）を endsAt にする
 */
export const resolvePlan = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: UserSubscription | null
}): ResolvedPlan => {
  const proEnds: (Date | null)[] = []
  if (promoProUntil !== null && now < promoProUntil) proEnds.push(promoProUntil)
  if (subscription !== null && isPlanAtLeast(subscription.plan, "pro") && isPeriodActive(subscription, now)) {
    proEnds.push(subscription.endsAt)
  }

  if (proEnds.length === 0) return { endsAt: null, plan: "free" }
  if (proEnds.includes(null)) return { endsAt: null, plan: "pro" }
  const endTimes = proEnds.flatMap((endsAt) => (endsAt === null ? [] : [endsAt.getTime()]))
  return { endsAt: new Date(Math.max(...endTimes)), plan: "pro" }
}

/**
 * 2 つの決めたプランが、同じプランで同じ期限かを判定する。期限は時刻で比べる（別の Date でも同じ時刻なら同じ）
 */
export const isSamePlanPeriod = (a: ResolvedPlan, b: ResolvedPlan): boolean =>
  a.plan === b.plan && (a.endsAt === null || b.endsAt === null ? a.endsAt === b.endsAt : a.endsAt.getTime() === b.endsAt.getTime())

/**
 * プランで使える機能と上限（Entitlements）を返す。pro なら Pro の、それ以外は無料の機能と上限を返す
 */
export const getEntitlements = (plan: Plan): Entitlements =>
  /**
   * 呼び出し側が書き換えても定数に響かないよう、毎回写しを返す
   */
  ({ ...(plan === "pro" ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS) })

/**
 * 問題を新しく始めると、1 日の新しい問題の上限に当たるかを判定する。上限が無い（Pro）か、その問題に前の挑戦があれば（解き直し）当たらない。
 * 当たるときは、上限を number に絞った usage として扱える
 */
export const isDailyNewPassageLimitReached = (usage: DailyNewPassageUsage): usage is DailyNewPassageUsage & { limit: number } =>
  !usage.hasAttemptedPassage && usage.limit !== null && usage.usedCount >= usage.limit

/**
 * 今日まだ始められる新しい問題の数を返す。同時に始められて上限を超えていても 0 にする
 */
export const calculateRemainingDailyNewPassages = ({ limit, usedCount }: { limit: number; usedCount: number }): number =>
  Math.max(0, limit - usedCount)

type VocabularyLimits = Pick<Entitlements, "vocabularyCardLimit" | "vocabularyDailyReviewLimit">

/**
 * 単語帳の答えが Free の上限に当たるかを判定し、当たった上限を返す（当たらなければ null）。
 * 新しい単語への初めての答え（カードを作る）はカードの数の上限で、作ってあるカードへの答え（復習）は 1 日の復習の上限で見る。上限が無ければ（Pro）当たらない
 */
export const findReachedVocabularyLimit = ({
  entitlements,
  isNewCard,
  usage,
}: {
  entitlements: VocabularyLimits
  isNewCard: boolean
  usage: VocabularyUsage
}): ReachedVocabularyLimit | null => {
  const candidate = isNewCard
    ? { key: "vocabularyCards" as const, limit: entitlements.vocabularyCardLimit, used: usage.cardCount }
    : { key: "vocabularyDailyReviews" as const, limit: entitlements.vocabularyDailyReviewLimit, used: usage.reviewedTodayCount }
  if (candidate.limit === null || candidate.used < candidate.limit) return null
  return { key: candidate.key, limit: candidate.limit, used: candidate.used }
}

/**
 * count を、上限（limit。null は上限なし）から使った数（used）を引いた残りまでにする。使った数が上限を超えていても 0 にする
 */
const capByRemaining = (count: number, limit: number | null, used: number): number =>
  limit === null ? count : Math.min(count, Math.max(0, limit - used))

/**
 * 今日の単語帳に出す復習と新しい単語の数を、Free の上限で切って返す。
 * 復習は今日の復習（dueCount）を 1 日の復習の上限の残りまで、新しい単語は今日出す新しい単語（todayNewCount。1 日の新しい単語の上限で切った数）を
 * カードの数の上限の残りまでにする。上限が無ければ（Pro）切らない
 */
export const calculateTodayVocabularyCounts = ({
  dueCount,
  entitlements,
  todayNewCount,
  usage,
}: {
  dueCount: number
  entitlements: VocabularyLimits
  todayNewCount: number
  usage: VocabularyUsage
}): { todayNewCount: number; todayReviewCount: number } => ({
  todayNewCount: capByRemaining(todayNewCount, entitlements.vocabularyCardLimit, usage.cardCount),
  todayReviewCount: capByRemaining(dueCount, entitlements.vocabularyDailyReviewLimit, usage.reviewedTodayCount),
})

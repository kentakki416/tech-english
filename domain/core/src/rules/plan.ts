import {
  CHECKOUT_SESSION_LIFETIME_MINUTES,
  ONGOING_SUBSCRIPTION_STATUSES,
  PAYMENT_FAILURE_GRACE_DAYS,
  PLAN_LIMITS,
  PLANS,
  PROMO_ENDING_NOTICE_DAYS,
  SUBSCRIPTION_RENEWAL_GRACE_DAYS,
  SUBSCRIPTION_STATUSES,
  TRIAL_ENDING_NOTICE_DAYS,
  YEARLY_TRIAL_DAYS,
} from "../const/plan"
import type {
  BillingInterval,
  CheckoutBlockReason,
  DailyNewPassageUsage,
  Entitlements,
  Plan,
  ReachedVocabularyLimit,
  ResolvedPlan,
  SubscriptionStatus,
  TodayVocabularyLimitStatus,
  UserSubscription,
  VocabularyUsage,
} from "../types/plan"

import { calculateTodayNewVocabularyCount } from "./vocabulary"

const MILLISECONDS_PER_DAY = 86_400_000

const MILLISECONDS_PER_MINUTE = 60_000

/**
 * プランを決めるのに使う、購読の行の項目
 */
type PlanDeterminingSubscription = Pick<UserSubscription, "cancelAtPeriodEnd" | "endsAt" | "plan" | "source" | "startsAt" | "status">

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
 * 文字列が購読の状態（SUBSCRIPTION_STATUSES）のどれかかを判定し、SubscriptionStatus に絞り込む
 */
export const isSubscriptionStatus = (value: string): value is SubscriptionStatus =>
  (SUBSCRIPTION_STATUSES as readonly string[]).includes(value)

/**
 * 購読の状態が、支払いの続いている（または払い直しを待っている）状態（ONGOING_SUBSCRIPTION_STATUSES）かを判定する
 */
export const isSubscriptionOngoing = (status: SubscriptionStatus): boolean =>
  (ONGOING_SUBSCRIPTION_STATUSES as readonly SubscriptionStatus[]).includes(status)

/**
 * 購読の行が Pro でいられる期間の終わりを返す（null は期限なし）。解約を予約していない active・trialing の決済の購読（更新する購読）は、
 * 行の期限の SUBSCRIPTION_RENEWAL_GRACE_DAYS 日後、それ以外の行は行の期限
 */
const calculateSubscriptionProEndsAt = (subscription: PlanDeterminingSubscription): Date | null => {
  const isRenewing = subscription.source === "stripe"
    && !subscription.cancelAtPeriodEnd
    && (subscription.status === "active" || subscription.status === "trialing")
  if (!isRenewing || subscription.endsAt === null) return subscription.endsAt
  return new Date(subscription.endsAt.getTime() + SUBSCRIPTION_RENEWAL_GRACE_DAYS * MILLISECONDS_PER_DAY)
}

/**
 * 購読の行で now に Pro になるなら、その Pro の終わり（null は期限なし）を返す。Pro にならなければ null を返す。
 * 行の期間（終わりは calculateSubscriptionProEndsAt）の中の plan が pro の行だけを見て、状態が active なら Pro、
 * trialing なら解約を予約していなければ Pro（体験の途中の解約はその時点で Free）、
 * past_due なら期間の始まりから PAYMENT_FAILURE_GRACE_DAYS 日の直前まで Pro、ほかの状態は Pro にしない
 */
const findSubscriptionProPeriod = (subscription: PlanDeterminingSubscription, now: Date): { endsAt: Date | null } | null => {
  const proEndsAt = calculateSubscriptionProEndsAt(subscription)
  if (!isPlanAtLeast(subscription.plan, "pro") || !isPeriodActive({ endsAt: proEndsAt, startsAt: subscription.startsAt }, now)) return null
  if (subscription.status === "active") return { endsAt: proEndsAt }
  if (subscription.status === "trialing") return subscription.cancelAtPeriodEnd ? null : { endsAt: proEndsAt }
  if (subscription.status !== "past_due") return null

  const graceEndsAt = new Date(subscription.startsAt.getTime() + PAYMENT_FAILURE_GRACE_DAYS * MILLISECONDS_PER_DAY)
  if (now >= graceEndsAt) return null
  return { endsAt: subscription.endsAt !== null && subscription.endsAt < graceEndsAt ? subscription.endsAt : graceEndsAt }
}

/**
 * 利用者の今のプランとその期限を決める。購読の行（状態の扱いは findSubscriptionProPeriod）と全員 Pro の期間（promoProUntil の直前まで）の
 * どちらかで Pro なら Pro、どちらでもなければ期限なしの free。両方で Pro なら、期限の遅い方（どちらかが期限なしなら期限なし）を endsAt にする
 */
export const resolvePlan = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: PlanDeterminingSubscription | null
}): ResolvedPlan => {
  const proEnds: (Date | null)[] = []
  if (promoProUntil !== null && now < promoProUntil) proEnds.push(promoProUntil)
  const subscriptionProPeriod = subscription === null ? null : findSubscriptionProPeriod(subscription, now)
  if (subscriptionProPeriod !== null) proEnds.push(subscriptionProPeriod.endsAt)

  if (proEnds.length === 0) return { endsAt: null, plan: "free" }
  if (proEnds.includes(null)) return { endsAt: null, plan: "pro" }
  const endTimes = proEnds.flatMap((endsAt) => (endsAt === null ? [] : [endsAt.getTime()]))
  return { endsAt: new Date(Math.max(...endTimes)), plan: "pro" }
}

/**
 * 全員 Pro の期間（promoProUntil の直前まで）の中なら、その期間の終わりを返す。期間の外か期間が無ければ null
 */
export const findActivePromoEndsAt = ({ now, promoProUntil }: { now: Date, promoProUntil: Date | null }): Date | null =>
  promoProUntil !== null && now < promoProUntil ? promoProUntil : null

/**
 * 全員 Pro の期間だけで Pro か（期間の中で、購読の行では Pro にならないか）を判定する。購読の行で Pro かは resolvePlan と同じに決める
 */
export const isPromoOnlyPro = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: PlanDeterminingSubscription | null
}): boolean =>
  findActivePromoEndsAt({ now, promoProUntil }) !== null
  && (subscription === null || findSubscriptionProPeriod(subscription, now) === null)

/**
 * 全員 Pro の期間の終わりの知らせを出すかを判定する。全員 Pro の期間だけで Pro（isPromoOnlyPro）で、期間の終わりまでが PROMO_ENDING_NOTICE_DAYS 日以内なら true
 */
export const shouldShowPromoEndingNotice = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: PlanDeterminingSubscription | null
}): boolean =>
  promoProUntil !== null
  && isPromoOnlyPro({ now, promoProUntil, subscription })
  && promoProUntil.getTime() - now.getTime() <= PROMO_ENDING_NOTICE_DAYS * MILLISECONDS_PER_DAY

/**
 * 無料体験の終わりの知らせを出すかを判定する。決済の購読（source が stripe）が体験中（trialing）で解約を予約しておらず、
 * 体験の終わりの前で、終わりまでが TRIAL_ENDING_NOTICE_DAYS 日以内なら true
 */
export const shouldShowTrialEndingNotice = ({
  now,
  subscription,
}: {
  now: Date
  subscription: Pick<UserSubscription, "cancelAtPeriodEnd" | "source" | "status" | "trialEndsAt"> | null
}): boolean =>
  subscription !== null
  && subscription.source === "stripe"
  && subscription.status === "trialing"
  // 体験の途中で解約を予約した人は、その時点で Free になり料金もかからないので知らせない
  && !subscription.cancelAtPeriodEnd
  && subscription.trialEndsAt !== null
  && now < subscription.trialEndsAt
  && subscription.trialEndsAt.getTime() - now.getTime() <= TRIAL_ENDING_NOTICE_DAYS * MILLISECONDS_PER_DAY

/**
 * 申し込み（Checkout）を始められない理由を返す。決済の購読（source が stripe）が支払いの続いている状態なら subscriptionOngoing、
 * 手で付けた購読（source が manual）で now に Pro なら manualPro（Pro かは resolvePlan と同じに決める）、全員 Pro の期間の中なら promoPeriod、
 * 決済をつないでいなければ billingUnavailable、始められるなら null（理由が重なれば、この順で先のもの）
 */
export const findCheckoutBlockReason = ({
  isBillingEnabled,
  now,
  promoProUntil,
  subscription,
}: {
  isBillingEnabled: boolean
  now: Date
  promoProUntil: Date | null
  subscription: PlanDeterminingSubscription | null
}): CheckoutBlockReason | null => {
  // 支払いの続いている人と手の Pro の人（全員 Pro の期間の後も Pro が続くことがある）には、期間の中でも「期間が終わってから申し込める」と知らせないよう、購読を先に見る
  if (subscription !== null && subscription.source === "stripe" && isSubscriptionOngoing(subscription.status)) return "subscriptionOngoing"
  if (subscription !== null && subscription.source === "manual" && findSubscriptionProPeriod(subscription, now) !== null) return "manualPro"
  if (findActivePromoEndsAt({ now, promoProUntil }) !== null) return "promoPeriod"
  if (!isBillingEnabled) return "billingUnavailable"
  return null
}

/**
 * 年額の無料体験を使えるかを判定する。体験は 1 人 1 回なので、体験を使った時刻（trialUsedAt）が無ければ使える
 */
export const isYearlyTrialAvailable = (trialUsedAt: Date | null): boolean => trialUsedAt === null

/**
 * 申し込み（Checkout）で付ける無料体験の終わりを返す。年額で体験をまだ使っていなければ now の YEARLY_TRIAL_DAYS 日と CHECKOUT_SESSION_LIFETIME_MINUTES 分後、
 * それ以外は null（体験なし）
 */
export const decideCheckoutTrialEndsAt = ({
  interval,
  now,
  trialUsedAt,
}: {
  interval: BillingInterval
  now: Date
  trialUsedAt: Date | null
}): Date | null => {
  if (interval !== "year" || !isYearlyTrialAvailable(trialUsedAt)) return null
  // Session が開いている間のいつ登録しても、体験が登録から YEARLY_TRIAL_DAYS 日を割らないよう、Session を開いておける分だけ後ろにする。
  // Stripe の画面は体験の残りを日で切り捨てて出すので、ちょうど YEARLY_TRIAL_DAYS 日後だと 1 日少なく出る
  return new Date(now.getTime() + YEARLY_TRIAL_DAYS * MILLISECONDS_PER_DAY + CHECKOUT_SESSION_LIFETIME_MINUTES * MILLISECONDS_PER_MINUTE)
}

/**
 * Stripe から届いた購読（incoming）で、利用者の購読の行（current）を書き換えるかを判定する。
 * 行が無い・行が同じ購読を指す・届いた購読が支払いの続いている状態なら書き換える
 */
export const shouldSyncStripeSubscription = ({
  current,
  incoming,
}: {
  current: Pick<UserSubscription, "stripeSubscriptionId"> | null
  incoming: { id: string, status: SubscriptionStatus }
}): boolean =>
  // 前に終わった別の購読の知らせが後から届いても、今の購読の行を書き換えないよう、別の購読は支払いの続いている状態のときだけ受ける
  current === null || current.stripeSubscriptionId === incoming.id || isSubscriptionOngoing(incoming.status)

/**
 * 2 つの決めたプランが、同じプランで同じ期限かを判定する。期限は時刻で比べる（別の Date でも同じ時刻なら同じ）
 */
export const isSamePlanPeriod = (a: ResolvedPlan, b: ResolvedPlan): boolean =>
  a.plan === b.plan && (a.endsAt === null || b.endsAt === null ? a.endsAt === b.endsAt : a.endsAt.getTime() === b.endsAt.getTime())

/**
 * プランで使える機能と上限（Entitlements）を返す。pro なら Pro の、それ以外は無料の機能と上限を返す
 */
export const getEntitlements = (plan: Plan): Entitlements =>
  // 呼び出し側が書き換えても定数に響かないよう、毎回写しを返す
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
 * 使った数（used）が上限（limit）に達しているかを判定する。上限が無ければ（null）達しない
 */
const hasReachedLimit = (limit: number | null, used: number): limit is number => limit !== null && used >= limit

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
  if (!hasReachedLimit(candidate.limit, candidate.used)) return null
  return { key: candidate.key, limit: candidate.limit, used: candidate.used }
}

/**
 * 上限（limit。null は上限なし）までの残りを返す。使った数（used）が上限を超えていても 0 にし、上限が無ければ null
 */
const calculateRemaining = (limit: number | null, used: number): number | null =>
  limit === null ? null : Math.max(0, limit - used)

/**
 * count を、上限（limit。null は上限なし）までの残りまでにする
 */
const capByRemaining = (count: number, limit: number | null, used: number): number => {
  const remaining = calculateRemaining(limit, used)
  return remaining === null ? count : Math.min(count, remaining)
}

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

/**
 * 今日の単語帳を Free の上限が止めているか（止めている上限・上限までの残り・新しい単語が明日また出るか）を返す。
 * カードの数の上限はカードが上限に達していれば、1 日の復習の上限は今日答えた復習が上限に達し、今日の復習（counts.dueCount）が残っていれば止めているとする。
 * 新しい単語が明日また出るのは、今日の新しい単語を 1 日の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）まで出し終え、まだ出ていない単語が残り、カードの数の上限で止めていない日
 */
export const judgeTodayVocabularyLimits = ({
  counts,
  entitlements,
  usage,
}: {
  counts: { dueCount: number; newCount: number; newStartedTodayCount: number }
  entitlements: VocabularyLimits
  usage: VocabularyUsage
}): TodayVocabularyLimitStatus => {
  const { vocabularyCardLimit: cardLimit, vocabularyDailyReviewLimit: dailyReviewLimit } = entitlements
  const isCardLimitReached = hasReachedLimit(cardLimit, usage.cardCount)
  return {
    blockingLimits: {
      // まだ出ていない単語が無くても止めているとする。問題を解いて増えた単語も、カードにできないため
      vocabularyCards: isCardLimitReached ? { limit: cardLimit } : null,
      vocabularyDailyReviews: counts.dueCount > 0 && hasReachedLimit(dailyReviewLimit, usage.reviewedTodayCount) ? { limit: dailyReviewLimit } : null,
    },
    newWordsResumeTomorrow: !isCardLimitReached && counts.newCount > 0 && calculateTodayNewVocabularyCount(counts) === 0,
    remaining: {
      vocabularyCards: calculateRemaining(cardLimit, usage.cardCount),
      vocabularyDailyReviews: calculateRemaining(dailyReviewLimit, usage.reviewedTodayCount),
    },
  }
}

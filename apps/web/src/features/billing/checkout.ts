import {
  BILLING_PRICES_YEN,
  CHECKOUT_SESSION_LIFETIME_MINUTES,
  type CreateCheckoutSessionRequest,
  type CreateCheckoutSessionResponse,
  createCheckoutSessionRequestSchema,
  type GetCheckoutSessionResponse,
  YEARLY_TRIAL_DAYS,
} from "@repo/api-schema"

import { formatDateInTimeZone, formatDateTimeInTimeZone, formatYen } from "@/libs/format"

export type CheckoutInterval = CreateCheckoutSessionRequest["interval"]

/**
 * 最終確認画面に出す申し込みの内容。quotedAt は内容を決めた時刻（今日と更新の日の元）、trialEndsAt は年額の無料体験の終わり（体験なしは null）。
 * 時刻は ISO 8601
 */
export type CheckoutQuote = {
  hasTrial: boolean
  quotedAt: string
  trialEndsAt: string | null
}

/**
 * 申し込みの内容の表の 1 行。strongText は内容の初めに太字で出す文（無ければ null）、text はその後に続く文（無ければ null）
 */
export type CheckoutTermsRow = {
  label: string
  strongText: string | null
  text: string | null
}

const MILLISECONDS_PER_MINUTE = 60_000

const MILLISECONDS_PER_DAY = 86_400_000

/**
 * Session を作った時刻から無料体験が終わるまでの長さ（ミリ秒）。YEARLY_TRIAL_DAYS 日と CHECKOUT_SESSION_LIFETIME_MINUTES 分
 */
const CHECKOUT_TRIAL_LENGTH_MS = YEARLY_TRIAL_DAYS * MILLISECONDS_PER_DAY + CHECKOUT_SESSION_LIFETIME_MINUTES * MILLISECONDS_PER_MINUTE

/**
 * 最終確認画面で内容を決めてから、Stripe の画面で「登録」を押しうる分数。画面は 1 分ごとに内容を決め直し、Session は作ってから CHECKOUT_SESSION_LIFETIME_MINUTES 分開いている
 */
const CHECKOUT_REGISTRATION_WINDOW_MINUTES = CHECKOUT_SESSION_LIFETIME_MINUTES + 1

const CHECKOUT_PAGE_PATH = "/settings/plan/checkout"

export const BILLING_INTERVAL_NAMES: Record<CheckoutInterval, string> = {
  month: "月額",
  year: "年額",
}

const CANCELLATION_TEXT = "いつでも「設定」→「プラン」→「支払いの管理」から解約できます（メールでも受け付けます）。"
  + "解約すると次の更新日からの請求が止まり、今の期間の終わりまでは Pro を使えます。解約の手数料はかかりません。支払い済みの期間の日割りの返金はありません"

const MONTHS_PER_YEAR = 12

/**
 * 月額か年額かのクエリ（?interval=）を検証して返す。month・year 以外と無いときは null
 */
export const parseCheckoutInterval = (value: string | string[] | undefined): CheckoutInterval | null => {
  const parsedInterval = createCheckoutSessionRequestSchema.shape.interval.safeParse(value)
  return parsedInterval.success ? parsedInterval.data : null
}

/**
 * 月額か年額（interval）の最終確認画面のパスを返す
 */
export const buildCheckoutPageHref = (interval: CheckoutInterval): string => `${CHECKOUT_PAGE_PATH}?interval=${interval}`

/**
 * 最終確認画面に出す申し込みの内容を、now の時刻で決める。年額で無料体験を使えるなら、体験の終わりを now の CHECKOUT_TRIAL_LENGTH_MS 後にする
 */
export const buildCheckoutQuote = ({
  interval,
  isYearlyTrialAvailable,
  now,
}: {
  interval: CheckoutInterval
  isYearlyTrialAvailable: boolean
  now: Date
}): CheckoutQuote => {
  const hasTrial = interval === "year" && isYearlyTrialAvailable
  return {
    hasTrial,
    quotedAt: now.toISOString(),
    trialEndsAt: hasTrial ? new Date(now.getTime() + CHECKOUT_TRIAL_LENGTH_MS).toISOString() : null,
  }
}

/**
 * api が作った Checkout Session の体験の有無と体験の終わり（created）で、画面に出す申し込みの内容を作り直す。
 * 体験があれば、その終わりの CHECKOUT_TRIAL_LENGTH_MS 前（Session を作った時刻）を quotedAt にする
 */
export const buildCreatedCheckoutQuote = (
  quote: CheckoutQuote,
  created: Pick<CreateCheckoutSessionResponse, "has_trial" | "trial_ends_at">,
): CheckoutQuote => ({
  hasTrial: created.has_trial,
  quotedAt: created.trial_ends_at === null
    ? quote.quotedAt
    : new Date(Date.parse(created.trial_ends_at) - CHECKOUT_TRIAL_LENGTH_MS).toISOString(),
  trialEndsAt: created.trial_ends_at,
})

/**
 * 画面に出した申し込みの内容（quote）と、api が作った Checkout Session の内容（created）が同じかを判定する。
 * 体験の有無が同じで、体験の終わりが同じ分（画面は分まで出す）なら同じ
 */
export const isSameCheckoutQuote = (
  quote: Pick<CheckoutQuote, "hasTrial" | "trialEndsAt">,
  created: Pick<CreateCheckoutSessionResponse, "has_trial" | "trial_ends_at">,
): boolean => {
  if (quote.hasTrial !== created.has_trial) return false
  if (quote.trialEndsAt === null || created.trial_ends_at === null) return quote.trialEndsAt === created.trial_ends_at
  return Math.floor(Date.parse(quote.trialEndsAt) / MILLISECONDS_PER_MINUTE) === Math.floor(Date.parse(created.trial_ends_at) / MILLISECONDS_PER_MINUTE)
}

/**
 * Stripe の購読が、始まり（startedAt。ISO 8601）から月額は 1 か月・年額は 1 年たって更新される時刻（ISO 8601）を返す。
 * Stripe は期間を UTC の暦で数え、始まりと同じ日が無い月は、その月の末日（UTC）の同じ時刻にする
 */
const findStripeRenewalAt = (startedAt: string, interval: CheckoutInterval): string => {
  const start = new Date(startedAt)
  const renewalMonthIndex = start.getUTCMonth() + (interval === "month" ? 1 : MONTHS_PER_YEAR)
  const renewalYear = start.getUTCFullYear() + Math.floor(renewalMonthIndex / MONTHS_PER_YEAR)
  const renewalMonth = renewalMonthIndex % MONTHS_PER_YEAR
  const lastDayOfRenewalMonth = new Date(Date.UTC(renewalYear, renewalMonth + 1, 0)).getUTCDate()
  const renewalAt = new Date(startedAt)
  renewalAt.setUTCFullYear(renewalYear, renewalMonth, Math.min(start.getUTCDate(), lastDayOfRenewalMonth))
  return renewalAt.toISOString()
}

/**
 * 次の更新日の文（`2027年3月1日`）を、quotedAt から Session が閉じるまでのどの時刻に Stripe の画面で「登録」を押しても合うように作る。
 * 押す時刻で日が変わるときは、変わる時刻とその後の日を括弧で足す
 */
const formatStripeRenewalDate = (quotedAt: string, interval: CheckoutInterval, timeZone: string): string => {
  const quotedMinute = Math.floor(Date.parse(quotedAt) / MILLISECONDS_PER_MINUTE) * MILLISECONDS_PER_MINUTE
  const renewalDate = formatDateInTimeZone(findStripeRenewalAt(quotedAt, interval), timeZone)
  /**
   * 日が変わるのは UTC の 0 時（Stripe の暦の日の変わり目）と timeZone の 0 時で、どちらも分の境なので、1 分ずつ見ると変わる時刻ちょうどで見つかる。
   * 2 つが 61 分の中に両方入る（UTC との差が 1 時間以内のタイムゾーン）ときは、初めの変わり目だけを出す
   */
  for (let minutes = 1; minutes <= CHECKOUT_REGISTRATION_WINDOW_MINUTES; minutes++) {
    const registeredAt = new Date(quotedMinute + minutes * MILLISECONDS_PER_MINUTE).toISOString()
    const laterRenewalDate = formatDateInTimeZone(findStripeRenewalAt(registeredAt, interval), timeZone)
    if (laterRenewalDate !== renewalDate) {
      return `${renewalDate}（Stripe の画面で ${formatDateTimeInTimeZone(registeredAt, timeZone)} 以降に「登録」を押したときは ${laterRenewalDate}）`
    }
  }
  return renewalDate
}

/**
 * 体験なしの月額・年額の、最終確認画面の申し込みの内容の行を作る
 */
const buildPaidCheckoutTermsRows = (interval: CheckoutInterval, quote: CheckoutQuote, timeZone: string): CheckoutTermsRow[] => {
  const price = formatYen(BILLING_PRICES_YEN[interval])
  const isMonthly = interval === "month"
  return [
    { label: "プラン", strongText: null, text: `tech-english Pro（${BILLING_INTERVAL_NAMES[interval]}）` },
    {
      label: "契約の期間",
      strongText: null,
      text: `${isMonthly ? "1 か月" : "1 年"}ごとの自動更新。次の更新日は ${formatStripeRenewalDate(quote.quotedAt, interval, timeZone)}で、`
        + "以後も解約するまで同じ条件で更新されます",
    },
    {
      label: "料金",
      strongText: `${BILLING_INTERVAL_NAMES[interval]} ${price}（税込）`,
      text: isMonthly
        ? `1 年間続けた場合の合計の目安：${formatYen(BILLING_PRICES_YEN.month * MONTHS_PER_YEAR)}（税込）`
        : "無料体験は 1 人 1 回までのため、今日のお申し込みから請求します",
    },
    {
      label: "支払いの時期と方法",
      strongText: null,
      text: `クレジットカード。今日の申し込みのときに 1 回目の ${price}を支払い、以後は更新日ごとに自動で請求します`,
    },
    { label: "使い始め", strongText: null, text: "支払いが終わると、すぐに Pro を使えます" },
    { label: "申し込みの期間", strongText: null, text: "定めはありません" },
    { label: "解約", strongText: null, text: CANCELLATION_TEXT },
  ]
}

/**
 * 年額の無料体験つきの、最終確認画面の申し込みの内容の行を作る。体験の終わる日時（trialEndsAt）は分まで出す
 */
const buildTrialCheckoutTermsRows = (quote: CheckoutQuote, trialEndsAt: string, timeZone: string): CheckoutTermsRow[] => {
  const price = formatYen(BILLING_PRICES_YEN.year)
  const trialEndsAtText = formatDateTimeInTimeZone(trialEndsAt, timeZone)
  return [
    { label: "プラン", strongText: null, text: `tech-english Pro（年額・${YEARLY_TRIAL_DAYS} 日間の無料体験つき）` },
    {
      label: "契約の期間",
      strongText: null,
      text: `${YEARLY_TRIAL_DAYS} 日間の無料体験の後、1 年ごとの自動更新。体験の終わる ${formatDateInTimeZone(trialEndsAt, timeZone)}から、解約するまで同じ条件で更新されます`,
    },
    {
      label: "料金",
      strongText: `${trialEndsAtText} に ${price}（税込）を請求します`,
      text: `無料体験の間（${formatDateInTimeZone(quote.quotedAt, timeZone)}〜${trialEndsAtText}）は ${formatYen(0)}です。以後は 1 年ごとに ${price}（税込）`,
    },
    {
      label: "支払いの時期と方法",
      strongText: null,
      text: `クレジットカード。今日はカードを登録するだけで、請求はありません。${trialEndsAtText} に 1 回目の ${price}を支払い、以後は更新日ごとに自動で請求します`,
    },
    { label: "使い始め", strongText: null, text: "申し込みが終わると、すぐに Pro を使えます" },
    { label: "申し込みの期間", strongText: null, text: "定めはありません。無料体験は 1 人 1 回までです" },
    {
      label: "解約",
      strongText: null,
      text: `無料体験の間に解約すると、料金はかかりません（解約した時点で Free に戻ります）。${trialEndsAtText} までに「設定」→「プラン」→「支払いの管理」から解約してください（メールでも受け付けます）。`
        + "体験の後に解約すると、次の更新日からの請求が止まり、今の期間の終わりまでは Pro を使えます。解約の手数料はかかりません。支払い済みの期間の日割りの返金はありません",
    },
  ]
}

/**
 * 最終確認画面の申し込みの内容（プラン・契約の期間・料金・支払いの時期と方法・使い始め・申し込みの期間・解約）の行を、
 * 月額・年額（体験あり）・年額（体験なし）の文面で作る。日時は利用者のタイムゾーン（timeZone）で出す
 */
export const buildCheckoutTermsRows = (interval: CheckoutInterval, quote: CheckoutQuote, timeZone: string): CheckoutTermsRow[] =>
  quote.hasTrial && quote.trialEndsAt !== null
    ? buildTrialCheckoutTermsRows(quote, quote.trialEndsAt, timeZone)
    : buildPaidCheckoutTermsRows(interval, quote, timeZone)

/**
 * 完了画面に出す契約の内容の控え（プラン・次の請求・解約）の行を、完了した申し込みでできた購読（session）から作る。
 * 解約を予約していれば、次の請求は無いと出す
 */
export const buildCheckoutCompleteRows = (session: GetCheckoutSessionResponse, timeZone: string): CheckoutTermsRow[] => {
  const periodEndsAt = formatDateTimeInTimeZone(session.current_period_ends_at, timeZone)
  return [
    { label: "プラン", strongText: null, text: `tech-english Pro（${BILLING_INTERVAL_NAMES[session.interval]}）` },
    {
      label: "次の請求",
      strongText: session.cancel_at_period_end ? null : `${periodEndsAt} に ${formatYen(session.amount)}（税込）`,
      text: session.cancel_at_period_end ? `ありません（解約を予約しています。${periodEndsAt} に Free に戻ります）` : null,
    },
    { label: "解約", strongText: null, text: "「設定」→「プラン」→「支払いの管理」から、いつでも解約できます" },
  ]
}

/**
 * プランの画面に並べる申し込みの選択肢（月額・年額）。年額は、無料体験を使えるなら体験つきと書く
 */
export const buildCheckoutOptions = (isYearlyTrialAvailable: boolean): { href: string, interval: CheckoutInterval, label: string, note: string, price: string, unit: string }[] => [
  {
    href: buildCheckoutPageHref("month"),
    interval: "month",
    label: "月額で申し込む",
    note: "1 か月ごとに自動で更新します",
    price: formatYen(BILLING_PRICES_YEN.month),
    unit: "（税込）/ 月",
  },
  {
    href: buildCheckoutPageHref("year"),
    interval: "year",
    label: "年額で申し込む",
    note: isYearlyTrialAvailable ? `初めての方は ${YEARLY_TRIAL_DAYS} 日間の無料体験つき。体験の後に請求します` : "1 年ごとに自動で更新します",
    price: formatYen(BILLING_PRICES_YEN.year),
    unit: "（税込）/ 年",
  },
]

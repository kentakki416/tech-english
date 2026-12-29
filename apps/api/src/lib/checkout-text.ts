import { BILLING_PRICES_YEN, type BillingInterval, YEARLY_TRIAL_DAYS } from "@repo/domain"

import { formatDateInTimeZone, formatTimeInTimeZone } from "./time-zone"

/**
 * 税込みの料金の表記
 */
const PRICE_LABELS: Record<BillingInterval, string> = {
  month: `月額 ${BILLING_PRICES_YEN.month.toLocaleString("ja-JP")} 円`,
  year: `年額 ${BILLING_PRICES_YEN.year.toLocaleString("ja-JP")} 円`,
}

/**
 * 時刻を、タイムゾーンの地域での「2027 年 1 月 8 日 14:32」の形にする
 */
const formatJapaneseDateTime = (instant: Date, timeZone: string): string => {
  const [year, month, day] = formatDateInTimeZone(instant, timeZone).split("-")
  return `${year} 年 ${Number(month)} 月 ${Number(day)} 日 ${formatTimeInTimeZone(instant, timeZone)}`
}

/**
 * 申し込み（Stripe Checkout）の画面に出す、規約への同意の文と申し込みのボタンの上の文を作る。
 * 体験があれば（trialEndsAt）、体験の終わる日時を利用者のタイムゾーン（timeZone）で分まで書く
 */
export const buildCheckoutText = ({
  frontendUrl,
  interval,
  timeZone,
  trialEndsAt,
}: {
  frontendUrl: string
  interval: BillingInterval
  timeZone: string
  trialEndsAt: Date | null
}): { submitMessage: string, termsOfServiceMessage: string } => {
  const termsOfServiceMessage = `[利用規約](${frontendUrl}/legal/terms)と[特定商取引法に基づく表記](${frontendUrl}/legal/commerce-disclosure)に同意します`
  if (trialEndsAt !== null) {
    return {
      submitMessage: `${YEARLY_TRIAL_DAYS} 日間の無料体験の後、${formatJapaneseDateTime(trialEndsAt, timeZone)} に${PRICE_LABELS.year}（税込）を請求し、以後 1 年ごとに自動で更新します。`
        + "体験の間に tech-english の「設定」→「プラン」から解約すれば料金はかかりません。",
      termsOfServiceMessage,
    }
  }
  const renewal = interval === "month" ? "1 か月" : "1 年"
  return {
    submitMessage: `tech-english Pro（${PRICE_LABELS[interval]}・税込）は、解約するまで ${renewal}ごとに自動で更新されます。`
      + "tech-english の「設定」→「プラン」からいつでも解約でき、解約すると次の更新日から請求が止まります。",
    termsOfServiceMessage,
  }
}

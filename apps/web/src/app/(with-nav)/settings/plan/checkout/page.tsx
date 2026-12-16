import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { CheckoutConfirmationForm } from "@/components/features/billing/CheckoutConfirmationForm"
import { buildCheckoutQuote, parseCheckoutInterval } from "@/features/billing/checkout"
import { planApi } from "@/features/plan/plan.api"
import { getUser } from "@/features/user/get-user"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "お申し込み内容の最終確認",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * 申し込みの最終確認画面。選んだ月額か年額（?interval=）の申し込みの内容・規約への同意・Stripe の支払い画面へ進むボタンを出す。
 * 年額は無料体験を使えるなら体験つきの内容にし、体験の終わりは開いた時刻から決める。
 * interval が無効なとき・全員 Pro の期間の中・支払いの続いている購読があるときは、プランの画面へ移す
 */
export default async function CheckoutPage({ searchParams }: Props) {
  const [[user, userPlan], { interval: intervalParam }] = await Promise.all([
    Promise.all([getUser(), planApi.get()]).catch(redirectIfSessionRejected),
    searchParams,
  ])
  const interval = parseCheckoutInterval(intervalParam)
  const blockReason = userPlan.checkout.block_reason
  /**
   * 決済をつないでいない環境（billing_unavailable）は移さない。押したときに受付をまだ始めていないことを伝える
   */
  if (interval === null || blockReason === "promo_period" || blockReason === "subscription_ongoing") redirect("/settings/plan")

  const quote = buildCheckoutQuote({ interval, isYearlyTrialAvailable: userPlan.checkout.is_yearly_trial_available, now: new Date() })

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">お申し込み内容の最終確認</h1>
      <p className="mt-2 text-sm text-pretty text-fg-muted">以下の内容で tech-english Pro を申し込みます。内容を確かめてから進んでください。</p>
      <CheckoutConfirmationForm interval={interval} quote={quote} timeZone={user.timezone} />
    </main>
  )
}

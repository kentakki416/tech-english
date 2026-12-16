import type { Metadata } from "next"

import { CheckoutTermsList } from "@/components/features/billing/CheckoutTermsList"
import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { buildCheckoutCompleteRows } from "@/features/billing/checkout"
import { loadCompletedCheckout } from "@/features/billing/completed-checkout"
import { getUser } from "@/features/user/get-user"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "お申し込みの完了",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const UNREADABLE_MESSAGES = {
  billing_unavailable: "いまはお申し込みの内容を読めません。プランの画面で今のプランを確かめてください。",
  not_found: "お申し込みを確かめられませんでした。プランの画面で今のプランを確かめてください。",
} as const

/**
 * 申し込みの完了画面。Stripe から戻ったときの session_id の申し込みについて、プラン・次の請求の日時と金額・解約の方法を出す。
 * 申し込みを読めなければ理由の文とプランの画面へのリンクを出す
 */
export default async function CheckoutCompletePage({ searchParams }: Props) {
  const { session_id: sessionId } = await searchParams
  const [user, completedCheckout] = await Promise.all([getUser(), loadCompletedCheckout(sessionId)]).catch(redirectIfSessionRejected)

  if (completedCheckout.status !== "completed") {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-xl font-semibold text-fg">お申し込みの確認</h1>
        <p className="mt-2 text-sm text-pretty text-fg-muted">{UNREADABLE_MESSAGES[completedCheckout.status]}</p>
        <ButtonLink className="mt-6" href="/settings/plan" variant="primary">プランの画面へ</ButtonLink>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">お申し込みが完了しました</h1>
      <p className="mt-2 text-sm text-pretty text-fg-muted">tech-english Pro を使えるようになりました。</p>
      <Panel aria-label="契約の内容" className="mt-6">
        <CheckoutTermsList rows={buildCheckoutCompleteRows(completedCheckout.session, user.timezone)} />
      </Panel>
      <p className="mt-4 text-sm text-pretty text-fg-muted">領収書は、Stripe から登録のメールアドレスに届きます。</p>
      <ButtonLink className="mt-6" href="/" size="lg" variant="primary">ホームへ</ButtonLink>
    </main>
  )
}

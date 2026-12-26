import type { GetUserPlanResponse } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { buildCheckoutOptions } from "@/features/billing/checkout"
import { formatDateTimeInTimeZone } from "@/libs/format"

/**
 * プランの画面の「申し込み」の区画。申し込みを始められるなら月額・年額の選択肢（同じ重さで並べ、どちらも選んだ状態にしない）、
 * 全員 Pro の期間の中なら申し込める日時（期間の終わり）だけ、決済をつないでいなければ受付をまだ始めていないことを出す。
 * 支払いの続いている購読があるときと、手で付けた Pro の期間の中は何も出さない
 */
export function PlanCheckoutSection({ checkout, timeZone }: { checkout: GetUserPlanResponse["checkout"], timeZone: string }) {
  if (checkout.block_reason === "subscription_ongoing" || checkout.block_reason === "manual_pro") return null

  return (
    <section aria-labelledby="payment-heading">
      <h2 className="text-base font-semibold text-fg" id="payment-heading">申し込み</h2>
      {checkout.block_reason === "promo_period" && checkout.promo_ends_at !== null && (
        <p className="mt-1 text-sm text-pretty text-fg-muted">
          {`公開記念の期間が終わる ${formatDateTimeInTimeZone(checkout.promo_ends_at, timeZone)} から申し込めます。`}
        </p>
      )}
      {checkout.block_reason === "billing_unavailable" && (
        <p className="mt-1 text-sm text-pretty text-fg-muted">お支払いの受付は、まだ始めていません。いまは Pro を申し込めず、料金がかかることもありません。</p>
      )}
      {checkout.block_reason === null && (
        <>
          <p className="mt-1 text-sm text-pretty text-fg-muted">月額か年額を選んでください。次の画面で、お申し込みの内容を確かめられます。</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {buildCheckoutOptions(checkout.is_yearly_trial_available).map(option => (
              <li key={option.interval}>
                <Panel as="div" className="flex h-full flex-col">
                  <p className="text-2xl font-bold text-fg">
                    {option.price}
                    <span className="text-sm font-normal text-fg-muted">{option.unit}</span>
                  </p>
                  <p className="mt-1 mb-4 grow text-sm text-pretty text-fg-muted">{option.note}</p>
                  <ButtonLink href={option.href} isBlock variant="secondary">{option.label}</ButtonLink>
                </Panel>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

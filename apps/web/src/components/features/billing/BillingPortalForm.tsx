"use client"

import { useActionState } from "react"

import { openBillingPortalAction, type OpenBillingPortalState } from "@/app/(with-nav)/settings/plan/actions"
import { SubmitButton } from "@/components/ui/SubmitButton"
import { BILLING_PORTAL_BUTTON_LABEL } from "@/features/billing/billing-portal"

import { useReloadOnBackForwardRestore } from "./use-reload-on-back-forward-restore"

const PORTAL_FAILURE_MESSAGES: Record<NonNullable<OpenBillingPortalState["failure"]>, string> = {
  billing_unavailable: "いまは支払いの管理を開けません。時間をおいて、もう一度お試しください。",
  error: "支払いの管理を開けませんでした。時間をおいて、もう一度お試しください。",
  not_found: "お申し込みの記録が見つかりませんでした。",
}

/**
 * 支払いの管理（Stripe Customer Portal。解約・カードの変更）を開くボタン。開けなければ理由の文を出す。
 * 戻るで bfcache から戻されたら画面を読み込み直す
 */
export function BillingPortalForm() {
  const [state, formAction] = useActionState(openBillingPortalAction, { failure: null })
  useReloadOnBackForwardRestore()
  return (
    <form action={formAction} className="mt-4">
      <SubmitButton pendingLabel="移動しています…" variant="secondary">{BILLING_PORTAL_BUTTON_LABEL}</SubmitButton>
      {state.failure !== null && <p className="mt-2 text-sm text-wrong" role="alert">{PORTAL_FAILURE_MESSAGES[state.failure]}</p>}
    </form>
  )
}

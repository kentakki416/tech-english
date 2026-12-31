"use client"

import { type FormEvent, startTransition, useActionState, useState } from "react"

import { type CheckoutFailure, startCheckoutAction, type StartCheckoutState } from "@/app/(with-nav)/settings/plan/checkout/actions"
import { Button, ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Panel } from "@/components/ui/Panel"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildCheckoutQuote, buildCheckoutTermsRows, buildCreatedCheckoutQuote, type CheckoutInterval } from "@/features/billing/checkout"
import { LEGAL_DOCUMENT_BY_SLUG } from "@/features/legal/legal-documents"
import { defineClassNames } from "@/libs/class-names"

import { assignLocation } from "./browser-location"
import { CheckoutTermsList } from "./CheckoutTermsList"
import { useMinuteClock } from "./use-minute-clock"
import { useReloadOnBackForwardRestore } from "./use-reload-on-back-forward-restore"

const LINK_CLASS = defineClassNames(`text-fg underline decoration-line-strong underline-offset-2 hover:decoration-primary ${FOCUS_RING_CLASS}`)

const FAILURE_MESSAGES: Record<CheckoutFailure, string> = {
  agreement_required: "利用規約とプライバシーポリシーへの同意を入れてから進んでください。",
  billing_unavailable: "お支払いの受付は、まだ始めていません。料金はかかっていません。",
  error: "Stripe の支払い画面を開けませんでした。料金はかかっていません。時間をおいて、もう一度お試しください。",
  manual_pro: "いまは申し込まなくても Pro を使えます。プランの画面で今のプランを確かめてください。",
  promo_period: "公開記念の期間中は申し込めません。期間中は全員が Pro を使えます。",
  subscription_ongoing: "お申し込み済みのプランがあります。プランの画面で今のプランを確かめてください。",
}

const INITIAL_STATE: StartCheckoutState = { status: "idle" }

/**
 * 別のタブで開く法務の文書へのリンク
 */
function LegalDocumentLink({ className = "", slug }: { className?: string, slug: "commerce-disclosure" | "privacy" | "terms" }) {
  const document = LEGAL_DOCUMENT_BY_SLUG[slug]
  return (
    <a className={`${LINK_CLASS} ${className}`} href={document.href} rel="noopener" target="_blank">
      {document.title}
      <span className="sr-only">（新しいタブで開く）</span>
    </a>
  )
}

/**
 * 最終確認画面の、申し込みの内容の表・規約への同意・「Stripe の支払い画面へ進む」と「戻る」。同意を入れるまで進めない。
 * 表の内容（年額の体験の終わり・更新の日）は、開いた時刻（openedAt）から分が変わるたびに今の時刻で作り直す。
 * 押すと api で申し込みを始めて Stripe の支払い画面へ移り、作った申し込みの内容が表と違えば、表をその内容に直し、同意を外して知らせる。
 * 同意を入れ直して押すと、その申し込みの Stripe の支払い画面へ移る。移るまでの間は押せず、戻るで bfcache から戻されたら頁を読み込み直す
 */
export function CheckoutConfirmationForm({
  interval,
  isYearlyTrialAvailable,
  openedAt,
  timeZone,
}: {
  interval: CheckoutInterval
  isYearlyTrialAvailable: boolean
  openedAt: string
  timeZone: string
}) {
  const [state, formAction] = useActionState(startCheckoutAction, INITIAL_STATE)
  /**
   * 同意を入れた時点の state（外していれば null）。作った申し込みの内容が変わった（quote_changed）後は、その後に入れ直した同意だけを数える
   */
  const [agreedState, setAgreedState] = useState<StartCheckoutState | null>(null)
  const isAgreed = agreedState !== null && (state.status !== "quote_changed" || agreedState === state)
  /**
   * 送信した時点の state。同じ state のままなら結果を待っているか、Stripe へ移っている途中（redirect は state を変えない）
   */
  const [submittedState, setSubmittedState] = useState<StartCheckoutState | null>(null)
  const [isOpeningCreatedCheckout, setIsOpeningCreatedCheckout] = useState(false)
  const isLeaving = submittedState === state || isOpeningCreatedCheckout
  useReloadOnBackForwardRestore()

  const quotedAt = useMinuteClock({ initialTime: openedAt, isPaused: isLeaving || state.status === "quote_changed" })
  const currentQuote = buildCheckoutQuote({ interval, isYearlyTrialAvailable, now: new Date(quotedAt) })
  const shownQuote = state.status === "quote_changed"
    ? buildCreatedCheckoutQuote(currentQuote, { has_trial: state.hasTrial, trial_ends_at: state.trialEndsAt })
    : currentQuote

  /**
   * form の値（同意・月額か年額・画面に出した体験の終わり）を startCheckoutAction に送る。結果を待つ間と移る途中は送らない
   */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    /**
     * 2 回目で作った申し込みが、移る途中の 1 回目の申し込みを閉じるので送らない
     */
    if (isLeaving) return
    const formData = new FormData(event.currentTarget)
    setSubmittedState(state)
    /**
     * form の action に渡すと、action の後に React が form を初期の値に戻し、同意の印が画面の上だけ外れるので、ここで呼ぶ
     */
    startTransition(() => formAction(formData))
  }

  return (
    <>
      <Panel aria-label="お申し込みの内容" className="mt-6">
        <CheckoutTermsList rows={buildCheckoutTermsRows(interval, shownQuote, timeZone)} />
      </Panel>

      <form className="mt-6" onSubmit={handleSubmit}>
        <input name="interval" type="hidden" value={interval} />
        <input name="quoted_trial_ends_at" type="hidden" value={shownQuote.trialEndsAt ?? ""} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg">
          <input
            checked={isAgreed}
            className={`size-5 shrink-0 cursor-pointer accent-primary ${FOCUS_RING_CLASS}`}
            name="agreement"
            type="checkbox"
            onChange={event => setAgreedState(event.target.checked ? state : null)}
          />
          <span>
            <LegalDocumentLink slug="terms" />と<LegalDocumentLink slug="privacy" />に同意します
          </span>
        </label>
        {/* 文の中に無い 1 つだけのリンクなので、押せる範囲を 44px に広げる。広げた分が上の同意の行に重ならないよう 16px 離す */}
        <p className="mt-4 text-sm">
          <LegalDocumentLink className={TAP_TARGET_CLASS} slug="commerce-disclosure" />
        </p>

        {state.status === "failed" && <p className="mt-4 text-sm text-pretty text-wrong" role="alert">{FAILURE_MESSAGES[state.failure]}</p>}
        {/**
          * 375px では表の上はボタンの位置から見えないので、知らせはボタンのすぐ上に出す
          */}
        {state.status === "quote_changed" && (
          <p className="mt-4 rounded-control border border-line-strong bg-raised px-4 py-3 text-sm text-pretty text-fg" role="alert">
            お申し込みの内容を、手続きを始めた時刻に合わせて直しました。上の内容を確かめ、同意を入れ直してから「Stripe の支払い画面へ進む」を押してください。
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {state.status === "quote_changed"
            ? (
              <Button
                disabled={!isAgreed}
                isBusy={isOpeningCreatedCheckout}
                size="lg"
                variant="primary"
                onClick={() => {
                  setIsOpeningCreatedCheckout(true)
                  assignLocation(state.url)
                }}
              >
                {isOpeningCreatedCheckout ? "移動しています…" : "Stripe の支払い画面へ進む"}
              </Button>
            )
            : (
              <Button disabled={!isAgreed} isBusy={isLeaving} size="lg" type="submit" variant="primary">
                {isLeaving ? "移動しています…" : "Stripe の支払い画面へ進む"}
              </Button>
            )}
          <ButtonLink href="/settings/plan" size="lg" variant="secondary">戻る</ButtonLink>
        </div>
        <p className="mt-4 max-w-[40em] text-xs text-pretty text-fg-muted [word-break:auto-phrase]">
          次の画面（Stripe の支払い画面）でカード情報を入れ、「登録」を押すと申し込みが確定します。カード情報は Stripe が扱い、tech-english には保存されません。
        </p>
      </form>
    </>
  )
}

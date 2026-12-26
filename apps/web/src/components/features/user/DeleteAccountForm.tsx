"use client"

import { useActionState, useEffect, useRef, useState } from "react"

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import type { DeleteAccountState } from "@/app/(with-nav)/settings/delete-account/actions"
import { Button, ButtonLink } from "@/components/ui/Button"

type DeleteAccountAction = (prevState: DeleteAccountState, formData: FormData) => Promise<DeleteAccountState>

const FAILURE_MESSAGE_ID = "delete-account-failure"

const FAILURE_MESSAGES: Record<NonNullable<DeleteAccountState["failure"]>, string> = {
  failed: "削除できませんでした。時間をおいてもう一度お試しください。",
  unconfirmed: "削除できたか確かめられませんでした。もう一度押してください（削除が済んでいたときも、押すと完了の画面に進みます）",
}

const DELETED_ITEMS: { description: string, label: string }[] = [
  { description: "名前・アイコン・メールアドレス・タイムゾーン・GitHub アカウントとの紐づけ", label: "アカウント情報" },
  { description: "すべての挑戦・回答・調べた単語。カレンダー・連続日数・統計も消えます", label: "学習の記録" },
  { description: "目標の設定", label: "目標" },
  { description: "設定と、各端末に予約された通知", label: "リマインダー" },
]

/**
 * アカウントの削除のフォーム。消えるデータの一覧と確認の入力欄を出し、確認の文字と一致すると削除のボタンが押せるようになり、押すと action を呼ぶ。
 * 失敗したときは、その理由を出して削除のボタンへフォーカスを戻す
 */
export function DeleteAccountForm({ action }: { action: DeleteAccountAction }) {
  const [deleteAccountState, formAction, isPending] = useActionState(action, { failure: null })
  const [confirmation, setConfirmation] = useState("")
  const isConfirmationMatched = confirmation.trim() === DELETE_ACCOUNT_CONFIRMATION_TEXT
  const deleteButtonRef = useRef<HTMLButtonElement>(null)

  /**
   * 送信中は削除のボタンが押せなくなり、押した人のフォーカスが body に落ちるので戻す。送信中にほかへ移ったフォーカスは奪わない。
   * 送信中も前の失敗の state が残るので、failure の文字列ではなく action が毎回返す新しい state に依存させ、同じ失敗が続いたときも戻す
   */
  useEffect(() => {
    if (deleteAccountState.failure === null || document.activeElement !== document.body) return
    deleteButtonRef.current?.focus()
  }, [deleteAccountState])

  return (
    <>
      <h1 className="mt-6 text-xl font-semibold text-fg">アカウントを削除</h1>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        削除はすぐに実行され、取り消せません。次のデータがすべて削除されます。
      </p>
      <dl className="mt-5 divide-y divide-line rounded-xl border border-line bg-surface">
        {DELETED_ITEMS.map(item => (
          <div key={item.label} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-sm text-fg">{item.label}</dt>
            <dd className="text-sm text-fg-muted">{item.description}</dd>
          </div>
        ))}
      </dl>

      <form action={formAction} className="mt-8">
        <label className="text-sm text-fg" htmlFor="confirmation">
          確認のため <code className="rounded border border-line bg-surface px-1.5 py-0.5 font-code text-[13px] text-wrong">{DELETE_ACCOUNT_CONFIRMATION_TEXT}</code> と入力してください
        </label>
        <input
          autoComplete="off"
          className="mt-3 w-full rounded-lg border-2 border-line-control bg-canvas px-3 py-2.5 font-code text-sm text-fg outline-none focus:border-wrong focus:ring-4 focus:ring-wrong/15"
          id="confirmation"
          name="confirmation"
          onChange={event => setConfirmation(event.target.value)}
          spellCheck={false}
          value={confirmation}
        />
        {/**
          * 成功すると action が完了画面へ redirect するので、ここは失敗だけを表示する
          */}
        {deleteAccountState.failure && (
          <p className="mt-4 text-sm text-wrong" id={FAILURE_MESSAGE_ID} role="alert">{FAILURE_MESSAGES[deleteAccountState.failure]}</p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <ButtonLink href="/settings" variant="ghost">キャンセル</ButtonLink>
          {/**
            * フォーカスを戻したときの読み上げが alert を遮っても、失敗したことがボタンの説明として伝わるようにする
            */}
          <Button
            ref={deleteButtonRef}
            aria-describedby={deleteAccountState.failure ? FAILURE_MESSAGE_ID : undefined}
            disabled={!isConfirmationMatched}
            isBusy={isPending}
            type="submit"
            variant="danger"
          >
            {isPending ? "削除しています…" : "アカウントを削除する"}
          </Button>
        </div>
      </form>
    </>
  )
}

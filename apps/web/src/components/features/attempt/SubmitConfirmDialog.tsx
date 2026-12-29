import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/Button"
import { Dialog } from "@/components/ui/Dialog"

/**
 * 回答を提出する前の確認のダイアログ。未回答の設問があればその数と不正解になることを、提出に失敗したら errorMessage を表示する。
 * 「戻る」で onCancel、「提出する」で onSubmit を呼び、提出中は「提出する」を送信中の表示にする。開いたとき（提出中なら、提出中でなくなったとき）に「提出する」へフォーカスを移す
 */
export function SubmitConfirmDialog({
  errorMessage,
  isSubmitting,
  unansweredCount,
  onCancel,
  onSubmit,
}: {
  errorMessage: string | null
  isSubmitting: boolean
  unansweredCount: number
  onCancel: () => void
  onSubmit: () => void
}) {
  const hasUnanswered = unansweredCount > 0
  const submitButtonRef = useRef<HTMLButtonElement>(null)

  /**
   * 提出中の「提出する」は押せずフォーカスを置けないので、開いたときだけ効く autoFocus ではなく、押せるようになったときに移す
   */
  useEffect(() => {
    if (!isSubmitting) submitButtonRef.current?.focus()
  }, [isSubmitting])

  return (
    <Dialog labelledBy="submit-confirm-title">
      <h2 className="text-lg font-semibold text-fg" id="submit-confirm-title">
        {hasUnanswered ? `未回答の設問が ${unansweredCount} 問あります` : "回答を提出しますか？"}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">
        {hasUnanswered ? "未回答の設問は不正解として採点されます。" : ""}提出すると回答は変更できません。
      </p>
      {/**
        * 失敗しても回答は端末に残っていて送り直せるので、ダイアログを閉じずに中に理由を出す
        */}
      {errorMessage && <p className="mt-3 text-sm text-wrong" role="alert">{errorMessage}</p>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button disabled={isSubmitting} variant="secondary" onClick={onCancel}>
          {hasUnanswered ? "戻って回答する" : "戻る"}
        </Button>
        <Button ref={submitButtonRef} isBusy={isSubmitting} onClick={onSubmit}>
          {isSubmitting ? "提出しています…" : "提出する"}
        </Button>
      </div>
    </Dialog>
  )
}

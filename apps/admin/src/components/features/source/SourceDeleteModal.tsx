"use client"

import { useState, useTransition } from "react"

import type { GetSourceListResponse } from "@repo/api-schema"

import { deleteSourceAction } from "@/app/(dashboard)/sources/actions"
import { Modal } from "@/components/ui/modal"
import { SOURCE_DELETE_FAILURE_MESSAGES, type SourceCollectionRunStatus, type SourceDeleteFailureReason } from "@/features/source/source.labels"
import { dangerOutlineButtonClass, outlineButtonClass } from "@/libs/ui-classes"

type SourceListItem = GetSourceListResponse["sources"][number]

/**
 * ソースと一緒に消える本文候補の件数を、削除の確認に出す文にする。公開中・下書きがあればその件数も添え、本文候補が無ければ無いと伝える
 */
const buildPassageImpactMessage = (counts: SourceListItem["passage_counts"]): string => {
  const passageTotal = Object.values(counts).reduce((sum, count) => sum + count, 0)
  if (passageTotal === 0) return "このソースに本文候補はありません。"
  const includedCountTexts = [
    ...(counts.published > 0 ? [`公開中 ${counts.published} 件`] : []),
    ...(counts.draft > 0 ? [`下書き ${counts.draft} 件`] : []),
  ]
  const includedCountNote = includedCountTexts.length > 0 ? `（${includedCountTexts.join("・")}を含む）` : ""
  return `本文候補 ${passageTotal} 件${includedCountNote}と、その解答の記録・音声も一緒に消えます。`
}

/**
 * ソースの削除の確認のモーダル。一緒に消える本文候補の件数を出し、「削除する」で Server Action に送って、成功したら閉じる。
 * 収集中・削除できなかったときは理由を出し、収集中と既に消えていたときは「削除する」を出さない
 */
export function SourceDeleteModal({ activeStatuses, onClose, source }: {
  activeStatuses: readonly SourceCollectionRunStatus[]
  onClose: () => void
  source: SourceListItem
}) {
  const [failureReason, setFailureReason] = useState<SourceDeleteFailureReason | null>(null)
  const [isPending, startTransition] = useTransition()
  const isCollecting = source.latest_collection_run !== null && activeStatuses.includes(source.latest_collection_run.status)
  const remainingFailureReason = failureReason === "collecting" ? null : failureReason
  const displayedReason = isCollecting ? "collecting" : remainingFailureReason
  const canDelete = !isCollecting && failureReason !== "not_found"

  /**
   * モーダルを閉じる。削除を送っている間は閉じずに何もしない
   */
  const closeUnlessPending = () => {
    /**
     * 送信中に閉じると、遅れて届いた成功が別のモーダルを閉じてしまうので、送信中は閉じさせない
     */
    if (!isPending) onClose()
  }

  /**
   * ソースの削除を Server Action に送る。成功したらモーダルを閉じ、失敗したら理由を出す
   */
  const deleteSource = () => {
    startTransition(async () => {
      const result = await deleteSourceAction(source.id).catch(() => ({ ok: false as const, reason: "failed" as const }))
      if (result.ok) {
        onClose()
        return
      }
      setFailureReason(result.reason)
    })
  }

  return (
    <Modal className="m-4 max-w-[520px] p-6 lg:p-8" isOpen onClose={closeUnlessPending}>
      <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">ソースを削除</h4>
      {displayedReason && (
        <div className="mt-4 rounded-xl border border-error-500 bg-error-50 p-4 text-sm dark:border-error-500/30 dark:bg-error-500/15" role="alert">
          <p className="font-medium text-gray-800 dark:text-white/90">{SOURCE_DELETE_FAILURE_MESSAGES[displayedReason]}</p>
        </div>
      )}
      <div className="mt-6">
        <p className="font-medium text-gray-800 dark:text-white/90">{source.name}</p>
        <p className="mt-1 text-sm break-all text-gray-500 dark:text-gray-400">{source.repository ?? source.site_url}</p>
      </div>
      {canDelete && (
        <>
          {source.passage_counts.published > 0 && (
            <p className="mt-3 text-sm font-medium text-error-600 dark:text-error-500">
              公開中の問題は学習者の画面から消え、解いた履歴と単語帳の出題にも影響します。
            </p>
          )}
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            {buildPassageImpactMessage(source.passage_counts)}この操作は取り消せません。同じ取得元は登録し直せますが、下書きの修正は戻りません。
          </p>
        </>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button autoFocus className={outlineButtonClass} onClick={closeUnlessPending} type="button">{canDelete ? "キャンセル" : "閉じる"}</button>
        {canDelete && <button className={dangerOutlineButtonClass} disabled={isPending} onClick={deleteSource} type="button">{isPending ? "削除中…" : "削除する"}</button>}
      </div>
    </Modal>
  )
}

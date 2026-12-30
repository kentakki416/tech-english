"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import {
  type PassageActionResult,
  regeneratePassageAudioAction,
  retryPassageAudioAction,
} from "@/app/(dashboard)/passages/[id]/actions"
import ComponentCard from "@/components/layout/ComponentCard"
import Badge from "@/components/ui/badge/Badge"
import { Modal } from "@/components/ui/modal"
import { type AdminPassageAudio, AUDIO_STATUS_LABELS } from "@/features/passage/passage.labels"
import { formatDateTime } from "@/libs/date"
import { outlineButtonClass, primaryButtonClass } from "@/libs/ui-classes"

type Props = {
  audio: AdminPassageAudio
  passageId: number
}

/**
 * 失敗にする試行の回数（cron の generate:audio の MAX_AUDIO_ATTEMPTS）。API は試行の回数を返さないので、文言にだけ使う
 */
const MAX_AUDIO_ATTEMPTS = 3

/**
 * 音声のカードに状態と並べて出す文を返す。準備中・生成中は前に作った音声があれば前回の作成日時、作成済みは作成日時と作り直しの依頼の日時（依頼があるときだけ）、
 * 失敗は失敗した回数を出す
 */
const listAudioMessages = (audio: AdminPassageAudio): string[] => {
  /**
   * 準備中・生成中で前に作った音声があるのは、公開し直した後の確認待ちのとき（非公開に戻した問題の作成済みの音声も、API が準備中として返す）
   */
  const previousGeneratedMessages = audio.generated_at ? [`前回の作成：${formatDateTime(audio.generated_at)}`] : []
  switch (audio.status) {
  case "pending":
    return ["公開中なら、生成タスク（generate:audio）が作成します。", ...previousGeneratedMessages]
  case "generating":
    return ["生成タスクが音声を作成しています。", ...previousGeneratedMessages]
  case "ready": {
    const generatedMessage = `作成日時：${audio.generated_at ? formatDateTime(audio.generated_at) : "―"}`
    if (!audio.regenerate_requested_at) return [generatedMessage]
    return [generatedMessage, `作り直しを待っています（依頼：${formatDateTime(audio.regenerate_requested_at)}）`]
  }
  case "failed":
    return [`音声の作成に ${MAX_AUDIO_ATTEMPTS} 回失敗しました。`]
  }
}

/**
 * 問題の読み上げの音声のカード。状態と作成日時、作成の失敗・作り直しの失敗のエラーを出す。
 * 失敗なら「再試行」、作成済みなら確認のダイアログの後に「作り直す」を Server Action に送り、成功したら詳細を取り直す
 */
export function PassageAudioCard({ audio, passageId }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false)
  const { color, label } = AUDIO_STATUS_LABELS[audio.status]
  /**
   * 再試行は下書きに戻した問題でも押せる（音声が作られるのは公開し直した後）
   */
  const isFailed = audio.status === "failed"
  const canRegenerate = audio.status === "ready" && audio.regenerate_requested_at === null
  /**
   * 作成済みでエラーがあるのは、voice の変更・作り直しに失敗して前の音声を出し続けているとき
   */
  const hasReadyError = audio.status === "ready" && audio.last_error !== null

  /**
   * 音声の操作（再試行・作り直し）の Server Action を transition の中で呼ぶ。成否にかかわらずダイアログを閉じ、失敗ならエラーを出し、成功なら詳細を取り直す
   */
  const executeAudioAction = (action: (id: number) => Promise<PassageActionResult>) => {
    setErrorMessage(null)
    startTransition(async () => {
      const result = await action(passageId)
      setIsRegenerateOpen(false)
      if (!result.ok) {
        setErrorMessage(result.error)
        return
      }
      router.refresh()
    })
  }

  return (
    <ComponentCard desc="公開した問題の本文を Amazon Polly で読み上げた音声" title="読み上げの音声">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-theme-sm text-gray-700 dark:text-gray-300">
            <Badge color={color} size="sm">{label}</Badge>
            {listAudioMessages(audio).map((message) => <span key={message}>{message}</span>)}
          </div>
          {isFailed && (
            <button
              className={`${outlineButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              disabled={isPending}
              onClick={() => executeAudioAction(retryPassageAudioAction)}
              type="button"
            >
              {isPending ? "再試行中…" : "再試行"}
            </button>
          )}
          {canRegenerate && (
            <button
              className={`${outlineButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
              disabled={isPending}
              onClick={() => setIsRegenerateOpen(true)}
              type="button"
            >
              作り直す
            </button>
          )}
        </div>
        {hasReadyError && (
          <p className="text-theme-sm text-gray-700 dark:text-gray-300">作り直しに失敗しています（今の音声を出し続けています）。</p>
        )}
        {(isFailed || hasReadyError) && (
          <pre className="max-h-40 overflow-y-auto rounded-lg bg-gray-50 p-3 font-mono text-theme-xs break-all whitespace-pre-wrap text-gray-700 dark:bg-white/3 dark:text-gray-300">
            {audio.last_error ?? "エラーの記録がありません。"}
          </pre>
        )}
        {errorMessage && (
          <p className="text-theme-sm text-error-600 dark:text-error-500" role="alert">{errorMessage}</p>
        )}
      </div>

      <Modal className="m-4 max-w-[520px] p-6 lg:p-8" isOpen={isRegenerateOpen} onClose={() => setIsRegenerateOpen(false)}>
        <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">読み上げの音声を作り直す</h4>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          生成タスク（generate:audio）が、本文が同じでも Amazon Polly で音声を作り直します（1 問 約 12 円。月の上限に数えます）。
          作り直すまでは今の音声を出し続けます。
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button className={outlineButtonClass} onClick={() => setIsRegenerateOpen(false)} type="button">キャンセル</button>
          <button
            className={primaryButtonClass}
            disabled={isPending}
            onClick={() => executeAudioAction(regeneratePassageAudioAction)}
            type="button"
          >
            {isPending ? "依頼中…" : "作り直す"}
          </button>
        </div>
      </Modal>
    </ComponentCard>
  )
}

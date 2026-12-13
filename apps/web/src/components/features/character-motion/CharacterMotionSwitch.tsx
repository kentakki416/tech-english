"use client"

import { useId, useOptimistic, useState, useTransition } from "react"

import type { UpdateCharacterMotionResult } from "@/app/(with-nav)/settings/actions"
import { useIsCharacterMotionStopped } from "@/components/ui/character-motion"
import { HAS_FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { defineClassNames } from "@/libs/class-names"

type UpdateCharacterMotionAction = (isStopped: boolean) => Promise<UpdateCharacterMotionResult>

const TRACK_CLASS = defineClassNames("relative block h-[22px] w-[38px] shrink-0 rounded-full border-2 border-line-control bg-canvas after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-fg-muted after:transition-[translate] after:duration-150 peer-checked:border-primary peer-checked:bg-primary peer-checked:after:translate-x-4 peer-checked:after:bg-on-primary motion-reduce:after:transition-none")

/**
 * 設定の「キャラクターの動きを止める」のスイッチと、短い演出は残ることの注記を出す。切り替えるとその場で action に送って保存し、保存中・保存できた・失敗の文言を出す。
 * オン・オフは CharacterMotionProvider から読み、保存に失敗したらその値に戻る
 */
export function CharacterMotionSwitch({ action }: { action: UpdateCharacterMotionAction }) {
  const isCharacterMotionStopped = useIsCharacterMotionStopped()
  const noteId = useId()
  /**
   * 保存して全部の画面が描き直されるまでの間も、押した後の位置に見せる
   */
  const [optimisticIsStopped, setOptimisticIsStopped] = useOptimistic(isCharacterMotionStopped)
  const [saveResult, setSaveResult] = useState<UpdateCharacterMotionResult | null>(null)
  const [isPending, startTransition] = useTransition()

  /**
   * isStopped をすぐスイッチに出して action で保存し、結果を saveResult に入れる
   */
  const saveIsStopped = (isStopped: boolean) => {
    setSaveResult(null)
    startTransition(async () => {
      setOptimisticIsStopped(isStopped)
      /**
       * 通信に失敗したときも設定の画面を残し、失敗の文を出してもう一度押せるようにする
       */
      const updateResult = await action(isStopped).catch((): UpdateCharacterMotionResult => ({ status: "error" }))
      startTransition(() => setSaveResult(updateResult))
    })
  }

  return (
    <div className="mt-4">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 sm:justify-start">
        <span className="text-sm text-fg">キャラクターの動きを止める</span>
        <span className={`relative flex rounded-full ${HAS_FOCUS_RING_CLASS}`}>
          <input
            aria-describedby={noteId}
            checked={optimisticIsStopped}
            className="peer sr-only"
            role="switch"
            type="checkbox"
            onChange={event => saveIsStopped(event.target.checked)}
          />
          <span aria-hidden className={TRACK_CLASS} />
        </span>
      </label>
      {isPending && <p className="text-sm text-fg-faint" role="status">保存しています…</p>}
      {!isPending && saveResult?.status === "saved" && <p className="text-sm text-correct" role="status">保存しました</p>}
      {!isPending && saveResult?.status === "error" && (
        <p className="text-sm text-wrong" role="alert">保存に失敗しました。時間をおいて再度お試しください。</p>
      )}
      <p className="mt-1 text-xs text-pretty text-fg-faint" id={noteId}>跳ねるなどの 1.5 秒以内の演出は残ります。演出も止めるときは、端末の「動きを減らす」をオンにしてください。</p>
    </div>
  )
}

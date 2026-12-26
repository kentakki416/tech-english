"use client"

import { useId, useOptimistic, useState, useTransition } from "react"

import type { UpdateCharacterMotionResult } from "@/app/(with-nav)/settings/actions"
import { useIsCharacterMotionStopped } from "@/components/ui/character-motion"
import { Switch } from "@/components/ui/Switch"

type UpdateCharacterMotionAction = (isStopped: boolean) => Promise<UpdateCharacterMotionResult>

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
      <Switch checked={optimisticIsStopped} describedBy={noteId} label="キャラクターの動きを止める" onChange={saveIsStopped} />
      {isPending && <p className="text-sm text-fg-faint" role="status">保存しています…</p>}
      {!isPending && saveResult?.status === "saved" && <p className="text-sm text-correct" role="status">保存しました</p>}
      {!isPending && saveResult?.status === "error" && (
        <p className="text-sm text-wrong" role="alert">保存に失敗しました。時間をおいて再度お試しください。</p>
      )}
      <p className="mt-1 text-xs text-pretty text-fg-faint" id={noteId}>跳ねるなどの 1.5 秒以内の演出は残ります。演出も止めるときは、端末の「動きを減らす」をオンにしてください。</p>
    </div>
  )
}

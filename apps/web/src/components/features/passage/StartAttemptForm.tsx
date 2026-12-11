"use client"

import { useActionState } from "react"

import type { StartAttemptState } from "@/app/(with-nav)/passages/[id]/actions"
import { SubmitButton } from "@/components/ui/SubmitButton"

type StartAttemptAction = (prev: StartAttemptState, formData: FormData) => Promise<StartAttemptState>

/**
 * 問題の挑戦を開始する（isResume なら再開する）ボタンのフォーム。押すと action を送り、送信中は送信中の文言にし、action が文を返したら失敗として表示する
 */
export function StartAttemptForm({ action, isResume }: { action: StartAttemptAction, isResume: boolean }) {
  const [state, formAction] = useActionState(action, {})

  return (
    <form action={formAction}>
      <SubmitButton isBlock pendingLabel={isResume ? "再開しています…" : "開始しています…"} size="lg">
        {isResume ? "再開する" : "開始する"}
      </SubmitButton>
      {state.message && <p className="mt-3 text-sm text-wrong" role="alert">{state.message}</p>}
    </form>
  )
}

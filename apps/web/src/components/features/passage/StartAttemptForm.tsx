"use client"

import { useActionState } from "react"

import type { StartAttemptState } from "@/app/passages/[id]/actions"
import { SubmitButton } from "@/components/ui/SubmitButton"

type StartAttemptAction = (prev: StartAttemptState, formData: FormData) => Promise<StartAttemptState>

export function StartAttemptForm({ action, isResume }: { action: StartAttemptAction, isResume: boolean }) {
  const [state, formAction] = useActionState(action, {})

  return (
    <form action={formAction} className="mt-6">
      <SubmitButton
        className="grid h-12 w-full place-items-center rounded-lg bg-primary text-base font-semibold text-on-primary outline-none hover:bg-primary-bright focus-visible:ring-2 focus-visible:ring-focus/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-wait disabled:opacity-70"
        pendingLabel={isResume ? "再開しています…" : "開始しています…"}
      >
        {isResume ? "再開する" : "開始する"}
      </SubmitButton>
      {state.message && <p className="mt-3 text-sm text-wrong" role="alert">{state.message}</p>}
    </form>
  )
}

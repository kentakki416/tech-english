"use client"

import { type Ref, useTransition } from "react"

import { Button } from "./Button"

/**
 * 「もう一度読み込む」のボタン。押すと onRetry を transition の中で呼び、その中の更新（onRetry が始めた取得を含む）が終わるまで、
 * 「読み込んでいます…」と出して押せなくする
 */
export function RetryButton({ onRetry, ref }: { onRetry: () => void, ref?: Ref<HTMLButtonElement> }) {
  const [isPending, startTransition] = useTransition()
  return (
    <Button ref={ref} isBusy={isPending} onClick={() => startTransition(onRetry)}>
      {isPending ? "読み込んでいます…" : "もう一度読み込む"}
    </Button>
  )
}

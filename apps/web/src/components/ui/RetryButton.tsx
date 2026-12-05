"use client"

import { useTransition } from "react"

import { Button } from "./Button"

/**
 * onRetry の中の更新（onRetry が transition の中で始めた取得を含む）が終わるまで、待っている状態にして押せなくする
 */
export function RetryButton({ onRetry }: { onRetry: () => void }) {
  const [isPending, startTransition] = useTransition()
  return (
    <Button isBusy={isPending} onClick={() => startTransition(onRetry)}>
      {isPending ? "読み込んでいます…" : "もう一度読み込む"}
    </Button>
  )
}

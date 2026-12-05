"use client"

import { useRouter } from "next/navigation"

import { Panel } from "@/components/ui/Panel"
import { RetryButton } from "@/components/ui/RetryButton"

/**
 * 進みを読み込めなかったときの確認問題の区画。本文は読めるまま、ここだけ読み込み直せるようにする
 */
export function GrammarExerciseUnavailable() {
  const router = useRouter()
  return (
    <Panel aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24" id="exercises">
      <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
      <p className="mt-2 text-sm text-fg-muted">確認問題を読み込めませんでした。通信を確かめて、もう一度読み込んでください</p>
      <div className="mt-4">
        <RetryButton onRetry={() => router.refresh()} />
      </div>
    </Panel>
  )
}

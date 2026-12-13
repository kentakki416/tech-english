"use client"

import { useRouter } from "next/navigation"

import { Panel } from "@/components/ui/Panel"
import { RetryButton } from "@/components/ui/RetryButton"
import { GRAMMAR_EXERCISES_ID } from "@/features/grammar/grammar-toc"

/**
 * 設問か進みを読み込めなかったときの確認問題の区画。読み込めなかったことを伝え、「もう一度読み込む」でページのサーバーの描画を取り直す（router.refresh）
 */
export function GrammarExerciseUnavailable() {
  const router = useRouter()
  return (
    <Panel aria-labelledby="exercises-heading" className="mt-8 scroll-mt-24" id={GRAMMAR_EXERCISES_ID}>
      <h2 className="text-lg font-bold text-fg" id="exercises-heading">確認問題</h2>
      <p className="mt-2 text-sm text-fg-muted">確認問題を読み込めませんでした。通信を確かめて、もう一度読み込んでください</p>
      {/**
        * 本文は読めるまま、確認問題だけを読み込み直せるようにする
        */}
      <div className="mt-4">
        <RetryButton onRetry={() => router.refresh()} />
      </div>
    </Panel>
  )
}

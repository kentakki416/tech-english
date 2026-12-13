"use client"

import { useCallback, useState } from "react"

import { type EvidenceQuestion, resolveEvidenceHighlight } from "@/features/attempt/evidence-highlight"

/**
 * 設問の根拠を本文でハイライトする状態を持ち、ハイライトしている設問の ID・PassageReader に渡す範囲と、押した設問の根拠に切り替える showEvidence を返す。
 * 最初は根拠のある最初の不正解の設問をハイライトする（スクロールはしない）
 */
export function useEvidenceHighlight(questions: EvidenceQuestion[]) {
  const [chosenQuestionId, setChosenQuestionId] = useState<number | null>(null)
  const evidenceHighlight = resolveEvidenceHighlight(questions, chosenQuestionId)

  /**
   * 設問の根拠を本文でハイライトし、根拠の段落を画面の中央へスクロールする。根拠の無い設問では何もしない
   */
  const showEvidence = useCallback((question: EvidenceQuestion) => {
    if (!question.evidence) return
    setChosenQuestionId(question.id)
    const blockIndex = question.evidence.block_index
    window.requestAnimationFrame(() => {
      /**
       * 本文の列だけがスクロールする画面でも、ページ全体がスクロールする画面でも、同じ呼び出しで根拠の段落を中央に合わせられる
       */
      document.getElementById(`block-${blockIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    })
  }, [])

  return { highlight: evidenceHighlight?.highlight ?? null, highlightQuestionId: evidenceHighlight?.questionId ?? null, showEvidence }
}

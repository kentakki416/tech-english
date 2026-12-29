"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { AttemptQuestion } from "@repo/api-schema"

import { type AdvanceDirection, findNextUnansweredQuestion } from "./next-unanswered-question"

/**
 * まだの設問に答えてから次のまだの設問へ送るまでの待ち。選んだ選択肢の色が替わったのを見てから移るため
 */
const AUTO_ADVANCE_DELAY_MS = 450

/**
 * 解答中の今の設問の添字を持ち、自分で移る操作（番号・前後のボタン・キー）と、答えた後に次のまだの設問へ送る動きを扱う。
 * 送る待ちは、選び直したとき・自分で移ったとき・isRunning が false になったとき（一時停止・期限切れ・提出中）と画面を離れるときに取り消す
 */
export function useQuestionNavigation({
  initialIndex,
  isRunning,
  questions,
}: {
  initialIndex: number
  isRunning: boolean
  questions: Pick<AttemptQuestion, "id">[]
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  /**
   * 次のまだの設問へ送って今の設問になったときの向き。自分で移ったら null に戻す
   */
  const [advanceDirection, setAdvanceDirection] = useState<AdvanceDirection | null>(null)
  /**
   * 最後のまだの設問に答えて、「提出する」を次の一手として示すか
   */
  const [isSubmitNudged, setIsSubmitNudged] = useState(false)
  const advanceTimerRef = useRef<number | null>(null)

  /**
   * 次のまだの設問へ送る待ちを取り消す
   */
  const cancelPendingAdvance = useCallback(() => {
    if (advanceTimerRef.current === null) return
    window.clearTimeout(advanceTimerRef.current)
    advanceTimerRef.current = null
  }, [])

  useEffect(() => {
    if (!isRunning) return
    return cancelPendingAdvance
  }, [cancelPendingAdvance, isRunning])

  /**
   * 選択肢を選んだ後に、選ぶ前の回答（previousAnswers）と一緒に呼ぶ。まだの設問に答えたなら AUTO_ADVANCE_DELAY_MS の後に次のまだの設問へ送り、
   * それが最後のまだの設問だったなら送らずに isSubmitNudged を true にする。選び直したときは送らず、送る待ちも取り消す
   */
  const advanceAfterAnswer = useCallback((questionId: number, choiceIndex: number, previousAnswers: Record<number, number>) => {
    cancelPendingAdvance()
    if (previousAnswers[questionId] !== undefined) return

    const nextQuestion = findNextUnansweredQuestion(
      questions,
      { ...previousAnswers, [questionId]: choiceIndex },
      questions.findIndex(question => question.id === questionId),
    )
    if (nextQuestion === null) {
      setIsSubmitNudged(true)
      return
    }
    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null
      setAdvanceDirection(nextQuestion.direction)
      setCurrentIndex(nextQuestion.index)
    }, AUTO_ADVANCE_DELAY_MS)
  }, [cancelPendingAdvance, questions])

  /**
   * 表示する設問を、最初から最後の設問の範囲に収めた添字の設問へ移す。次のまだの設問へ送る待ちは取り消す
   */
  const moveQuestion = useCallback((index: number) => {
    cancelPendingAdvance()
    setAdvanceDirection(null)
    setCurrentIndex(Math.min(Math.max(index, 0), questions.length - 1))
  }, [cancelPendingAdvance, questions.length])

  /**
   * 送ったときの向きを消し、送った先の中身の動きとフォーカスの移動をもう一度起こさないようにする
   */
  const clearAdvanceDirection = useCallback(() => setAdvanceDirection(null), [])

  return { advanceAfterAnswer, advanceDirection, clearAdvanceDirection, currentIndex, isSubmitNudged, moveQuestion }
}

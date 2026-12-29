"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { AttemptQuestion } from "@repo/api-schema"

import { type AdvanceDirection, findNextUnansweredQuestion } from "./next-unanswered-question"

/**
 * まだの設問に答えてから次のまだの設問へ送るまでの待ち。選んだ選択肢の色が替わったのを見てから移るため
 */
const AUTO_ADVANCE_DELAY_MS = 450

/**
 * 解答中の今の設問の添字を持ち、自分で移る操作と、答えた後に次のまだの設問へ送る動きを扱う。
 * 送る待ちは、自分で移ったとき・isRunning が false になったときと、画面を離れるときに取り消す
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
   * 送る待ちを張ったときに答えた設問の id（送り先ではない）。待ちが無いときは null
   */
  const pendingAdvanceQuestionIdRef = useRef<number | null>(null)

  /**
   * 次のまだの設問へ送る待ちを取り消す
   */
  const cancelPendingAdvance = useCallback(() => {
    pendingAdvanceQuestionIdRef.current = null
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
   * それが最後のまだの設問だったなら送らずに isSubmitNudged を true にする。同じ選択肢をもう一度選んだときは何もしない。
   * 別の選択肢に選び直したときは、その設問の送る待ちの間なら待ちを数え直して送り、待ちの外（送った後に戻ったときなど）なら送らない
   */
  const advanceAfterAnswer = useCallback((questionId: number, choiceIndex: number, previousAnswers: Record<number, number>) => {
    if (previousAnswers[questionId] === choiceIndex) return
    const isReselectingDuringWait = pendingAdvanceQuestionIdRef.current === questionId
    cancelPendingAdvance()
    if (previousAnswers[questionId] !== undefined && !isReselectingDuringWait) return

    const nextQuestion = findNextUnansweredQuestion(
      questions,
      { ...previousAnswers, [questionId]: choiceIndex },
      questions.findIndex(question => question.id === questionId),
    )
    if (nextQuestion === null) {
      setIsSubmitNudged(true)
      return
    }
    pendingAdvanceQuestionIdRef.current = questionId
    advanceTimerRef.current = window.setTimeout(() => {
      advanceTimerRef.current = null
      pendingAdvanceQuestionIdRef.current = null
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
   * 送ったときの向き（advanceDirection）を null に戻す
   */
  const clearAdvanceDirection = useCallback(() => setAdvanceDirection(null), [])

  return { advanceAfterAnswer, advanceDirection, clearAdvanceDirection, currentIndex, isSubmitNudged, moveQuestion }
}

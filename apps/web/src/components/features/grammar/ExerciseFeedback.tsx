"use client"

import { useEffect, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"

import { ExerciseResultDetails } from "./ExerciseResultDetails"

/**
 * 答えた直後の正誤の帯に、1 問の正誤・正しい答え・解説（不正解ならよくある間違いも）と、nextLabel の「次へ」のボタン（isNextPrimary なら primary、でなければ secondary）を出す。
 * 出たときにフォーカスを「次へ」へ移して帯の下端までスクロールし、「次へ」を押すと onNext を呼ぶ
 */
export function ExerciseFeedback({
  choiceOrder,
  exercise,
  feedback,
  isNextPrimary,
  nextLabel,
  onNext,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  feedback: Feedback
  isNextPrimary: boolean
  nextLabel: string
  onNext: () => void
}) {
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const { result } = feedback

  useEffect(() => {
    nextButtonRef.current?.focus({ preventScroll: true })
    /**
     * 640px 未満で下のタブに隠れないよう、帯の下端（「次へ」）まで見せる
     */
    nextButtonRef.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div className={`mt-5 rounded-control border-l-4 p-4 motion-safe:animate-feedback-rise ${result.is_correct ? "border-correct bg-correct-wash" : "border-wrong bg-wrong-wash"}`}>
      <ExerciseResultDetails choiceOrder={choiceOrder} exercise={exercise} result={result} />
      <Button ref={nextButtonRef} className="mt-4 w-full sm:w-auto" size="md" variant={isNextPrimary ? "primary" : "secondary"} onClick={onNext}>
        {nextLabel}
        <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
      </Button>
    </div>
  )
}

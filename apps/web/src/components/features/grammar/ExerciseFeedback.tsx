"use client"

import { useEffect, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"

import { ExerciseResultDetails } from "./ExerciseResultDetails"

/**
 * 答えた直後の正誤の帯。出たらフォーカスを「次へ」に移し、640px 未満で下のタブに隠れないよう帯の下端まで見せる
 */
export function ExerciseFeedback({
  choiceOrder,
  exercise,
  feedback,
  nextLabel,
  onNext,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  feedback: Feedback
  nextLabel: string
  onNext: () => void
}) {
  const nextRef = useRef<HTMLButtonElement>(null)
  const { result } = feedback

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true })
    nextRef.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div className={`mt-5 rounded-control border-l-4 p-4 motion-safe:animate-feedback-rise ${result.is_correct ? "border-correct bg-correct-wash" : "border-wrong bg-wrong-wash"}`}>
      <ExerciseResultDetails choiceOrder={choiceOrder} exercise={exercise} result={result} />
      <Button ref={nextRef} className="mt-4 w-full sm:w-auto" size="md" variant="primary" onClick={onNext}>
        {nextLabel}
        <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
      </Button>
    </div>
  )
}

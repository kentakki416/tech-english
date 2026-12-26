"use client"

import { useEffect, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"

import { ExerciseResultDetails } from "./ExerciseResultDetails"

/**
 * 答えた直後の正誤の帯に、1 問の正誤・正しい答え・解説（不正解ならよくある間違いも）と、nextLabel の「次へ」のボタンを出す。
 * 出たときにフォーカスを「次へ」へ移して帯の下端までスクロールし、「次へ」を押すと onNext を呼ぶ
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
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const nextAreaRef = useRef<HTMLDivElement>(null)
  const { result } = feedback

  useEffect(() => {
    nextButtonRef.current?.focus({ preventScroll: true })
    /**
     * 640px 未満で下のタブに隠れないよう、帯の下端（「次へ」と下の余白・枠の角）まで見せる。帯の外枠を送らないのは、
     * 解説が長く帯が画面より高いと、外枠の上端に合わせて送られ「次へ」が画面の外に出るため
     */
    nextAreaRef.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div className={`mt-5 rounded-control border-l-4 px-4 pt-4 motion-safe:animate-feedback-rise ${result.is_correct ? "border-correct bg-correct-wash" : "border-wrong bg-wrong-wash"}`}>
      <ExerciseResultDetails choiceOrder={choiceOrder} exercise={exercise} result={result} />
      <div ref={nextAreaRef} className="mt-4 pb-4">
        <Button ref={nextButtonRef} className="w-full sm:w-auto" size="md" variant="primary" onClick={onNext}>
          {nextLabel}
          <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
        </Button>
      </div>
    </div>
  )
}

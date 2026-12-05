"use client"

import { useEffect, useRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"
import { describeGrammarAnswer, isJapaneseText } from "@/features/grammar/exercise-text"

import { GrammarInlineText } from "./GrammarInlineText"

/**
 * 答えた直後の正誤の帯。出たらフォーカスを「次へ」に移し、640px 未満で下のタブに隠れないよう帯の下端まで見せる。
 * 不正解は責める言葉にせず、正しい答え・解説・よくある間違いで学べるようにする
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
  const correctAnswer = describeGrammarAnswer({ answer: result.correct_answer, choiceOrder, exercise })

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true })
    nextRef.current?.scrollIntoView({ block: "nearest" })
  }, [])

  return (
    <div className={`mt-5 rounded-control border-l-4 p-4 motion-safe:animate-feedback-rise ${result.is_correct ? "border-correct bg-correct-wash" : "border-wrong bg-wrong-wash"}`}>
      <div>
        <p className={`flex items-center gap-2 text-base font-bold ${result.is_correct ? "text-correct" : "text-wrong"}`}>
          <span aria-hidden>{result.is_correct ? "✓" : "✕"}</span>
          {result.is_correct ? "正解" : "もう一度見てみましょう"}
        </p>
        <p className="mt-2 text-sm text-fg">
          <span className="font-bold">正しい答え：</span>
          {isJapaneseText(correctAnswer) ? <GrammarInlineText text={correctAnswer} /> : (
            <span className="font-reading text-[15px]" lang="en"><GrammarInlineText text={correctAnswer} /></span>
          )}
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-fg">
        <span className="font-bold">解説：</span>
        <GrammarInlineText text={result.explanation_ja} />
      </p>
      {!result.is_correct && (
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          <span className="font-bold text-fg">よくある間違い：</span>
          <GrammarInlineText text={result.mistake_ja} />
        </p>
      )}
      <Button ref={nextRef} className="mt-4 w-full sm:w-auto" size="md" variant="primary" onClick={onNext}>
        {nextLabel}
        <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
      </Button>
    </div>
  )
}

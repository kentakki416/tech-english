import type { Ref } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"
import { defineClassNames } from "@/libs/class-names"

import { ExerciseResultDetails } from "./ExerciseResultDetails"

type FeedbackTone = "correct" | "wrong"

const BAND_TONE_CLASS: Record<FeedbackTone, string> = defineClassNames({
  correct: "border-correct bg-correct-wash",
  wrong: "border-wrong bg-wrong-wash",
})

/**
 * 640px 以上で、帯の下に続く「次へ」の区画を帯の続き（帯の下の余白と角）に見せる。640px 未満は区画を下のタブの上に張り付かせるので、帯とは別の箱にする
 */
const FOOT_TONE_CLASS: Record<FeedbackTone, string> = defineClassNames({
  correct: "sm:rounded-b-control sm:border-l-4 sm:border-correct sm:bg-correct-wash sm:px-4 sm:motion-safe:animate-feedback-rise",
  wrong: "sm:rounded-b-control sm:border-l-4 sm:border-wrong sm:bg-wrong-wash sm:px-4 sm:motion-safe:animate-feedback-rise",
})

/**
 * 正誤の帯の下に続ける「次へ」の区画のクラスを、正誤（isCorrect）で返す
 */
export const resolveFeedbackFootClassName = (isCorrect: boolean): string => FOOT_TONE_CLASS[isCorrect ? "correct" : "wrong"]

/**
 * 答えた直後の正誤の帯に、1 問の正誤・正しい答え・解説（不正解ならよくある間違いも）を出す。
 * 640px 以上は帯の下の余白と角を持たず、resolveFeedbackFootClassName の区画を下に続けて 1 つの帯に見せる
 */
export function ExerciseFeedback({
  bandRef,
  choiceOrder,
  exercise,
  feedback,
}: {
  bandRef?: Ref<HTMLDivElement>
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  feedback: Feedback
}) {
  const { result } = feedback

  return (
    <div ref={bandRef} className={`mt-5 rounded-control border-l-4 px-4 pt-4 max-sm:pb-4 sm:rounded-b-none motion-safe:animate-feedback-rise ${BAND_TONE_CLASS[result.is_correct ? "correct" : "wrong"]}`}>
      <ExerciseResultDetails choiceOrder={choiceOrder} exercise={exercise} result={result} />
    </div>
  )
}

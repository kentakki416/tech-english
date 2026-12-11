"use client"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { calculateFillBlankInputSize, splitSentenceAtBlank } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarInlineText"
import { ResultMark } from "./ResultMark"

type FillBlankExerciseData = Extract<GrammarPublicExercise, { type: "fill_blank" }>

const INPUT_CLASS = defineClassNames({
  correct: "border-correct bg-correct-wash",
  open: "border-line-control bg-canvas focus:border-focus",
  wrong: "border-wrong bg-wrong-wash",
})

/**
 * 穴埋めの問題の文を、空所の場所に入力欄を置いて出し（空所が無ければ文の後ろに置く）、採点の後は入力欄を正誤の色にして ✓ / ✕ を添える。
 * 入力は入力のまま onTextChange に渡し、入力欄の中の Enter（変換の確定の Enter は除く）で onSubmitRequest を呼ぶ。onTextChange を渡さないと読み取りだけ
 */
export function FillBlankExercise({
  describedById,
  exercise,
  feedback,
  text,
  onSubmitRequest,
  onTextChange,
}: {
  describedById?: string
  exercise: FillBlankExerciseData
  feedback: ExerciseFeedback | null
  text: string
  onSubmitRequest: () => void
  onTextChange?: (text: string) => void
}) {
  const sentenceAroundBlank = splitSentenceAtBlank(exercise.sentence)
  const tone = feedback ? (feedback.result.is_correct ? "correct" : "wrong") : "open"

  return (
    <p className="mt-4 font-reading text-[18px] leading-[2.2] text-fg" lang="en">
      <GrammarInlineText text={sentenceAroundBlank ? sentenceAroundBlank.before : `${exercise.sentence} `} />
      {/**
        * 入力はならさずに渡す（ならしは api が採点のときに行う）
        */}
      <input
        aria-describedby={describedById}
        aria-label="空所に入る語"
        autoCapitalize="off"
        autoComplete="off"
        className={`mx-1 h-11 max-w-full rounded-control border-2 px-2 font-reading text-[17px] text-fg ${FOCUS_RING_CLASS} ${INPUT_CLASS[tone]}`}
        readOnly={!onTextChange}
        size={calculateFillBlankInputSize(text)}
        spellCheck={false}
        value={text}
        onChange={event => onTextChange?.(event.target.value)}
        onKeyDown={event => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return
          event.preventDefault()
          onSubmitRequest()
        }}
      />
      {feedback && <ResultMark className="mr-1" isCorrect={feedback.result.is_correct} />}
      {sentenceAroundBlank && <GrammarInlineText text={sentenceAroundBlank.after} />}
    </p>
  )
}

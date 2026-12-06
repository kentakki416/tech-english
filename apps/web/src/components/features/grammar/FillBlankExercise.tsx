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
 * 送るのは入力のまま（ならしは api が採点のときに行う）。
 * Enter は入力欄の中でも「答える」にする（変換の確定の Enter は除く）。onTextChange を渡さない（採点の後・送信中）と読み取りだけ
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
  const sentence = splitSentenceAtBlank(exercise.sentence)
  const tone = feedback ? (feedback.result.is_correct ? "correct" : "wrong") : "open"

  return (
    <p className="mt-4 font-reading text-[18px] leading-[2.2] text-fg" lang="en">
      <GrammarInlineText text={sentence ? sentence.before : `${exercise.sentence} `} />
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
      {sentence && <GrammarInlineText text={sentence.after} />}
    </p>
  )
}

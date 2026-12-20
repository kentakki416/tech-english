import { Fragment } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { resolveChoiceOptionState } from "@/components/ui/choice-option-state"
import { ChoiceOption } from "@/components/ui/ChoiceOption"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { buildChoiceAnswerView, type ChoiceBlankTone, isJapaneseText, splitSentenceAtBlanks } from "@/features/grammar/exercise-text"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarInlineText"

type ChoiceExerciseData = Extract<GrammarPublicExercise, { type: "choice" }>

/**
 * 採点の後は、空所に入れた語を正誤の色にする
 */
const BLANK_TONE_CLASS: Record<ChoiceBlankTone, string> = defineClassNames({
  correct: "border-correct text-correct",
  open: "border-select text-select",
  wrong: "border-wrong text-wrong",
})

/**
 * 4 択の問題の文と選択肢を出す。文に空所があれば、選んだ（答えた）語を空所（2 つ以上ならそれぞれの空所）に入れ、採点の後は空所ごとに正誤の色にする。
 * 選択肢は order（表示の位置ごとの元の番号）の順に出し、押すと元の番号で onSelect を呼ぶ。正誤を照らすのも元の番号で行い、onSelect を渡さないと押せない
 */
export function ChoiceExercise({
  exercise,
  feedback,
  order,
  selectedIndex,
  onSelect,
}: {
  exercise: ChoiceExerciseData
  feedback: ExerciseFeedback | null
  order: readonly number[]
  selectedIndex: number | null
  onSelect?: (choiceIndex: number) => void
}) {
  const [firstSegment = "", ...segmentsAfterBlanks] = splitSentenceAtBlanks(exercise.sentence)
  const { answeredIndex, blankTones, blankWords, correctIndex } = buildChoiceAnswerView({
    blankCount: segmentsAfterBlanks.length,
    choices: exercise.choices,
    feedback,
    selectedIndex,
  })

  return (
    <div className="mt-4">
      {segmentsAfterBlanks.length > 0 ? (
        <p className="font-reading text-[18px] leading-relaxed text-fg" lang="en">
          <GrammarInlineText text={firstSegment} />
          {segmentsAfterBlanks.map((segment, blankIndex) => {
            const blankWord = blankWords?.[blankIndex]
            return (
              <Fragment key={blankIndex}>
                <span className={`mx-1 inline-block min-w-[5ch] border-b-2 px-1 text-center ${BLANK_TONE_CLASS[blankTones[blankIndex] ?? "open"]}`}>
                  {blankWord === undefined ? <span className="sr-only">空所</span> : <GrammarInlineText text={blankWord} />}
                </span>
                <GrammarInlineText text={segment} />
              </Fragment>
            )
          })}
        </p>
      ) : (
        <blockquote className="border-l-2 border-line-strong pl-4 font-reading text-[18px] leading-relaxed text-fg" lang="en">
          <GrammarInlineText text={exercise.sentence} />
        </blockquote>
      )}
      <ul className="mt-5 space-y-2.5">
        {order.map((choiceIndex, position) => {
          const choice = exercise.choices[choiceIndex] ?? ""
          return (
            <li key={choiceIndex}>
              <ChoiceOption
                index={position}
                isUserChoice={answeredIndex === choiceIndex}
                lang={isJapaneseText(choice) ? "ja" : "en"}
                state={resolveChoiceOptionState({ answeredIndex, choiceIndex, correctIndex, selectedIndex })}
                onSelect={onSelect && (() => onSelect(choiceIndex))}
              >
                <GrammarInlineText text={choice} />
              </ChoiceOption>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

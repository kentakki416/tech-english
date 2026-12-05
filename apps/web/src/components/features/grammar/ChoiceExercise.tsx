import type { GrammarPublicExercise } from "@repo/api-schema"

import { ChoiceOption } from "@/components/ui/ChoiceOption"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import { buildChoiceAnswerView, type ChoiceBlankTone, isJapaneseText, resolveChoiceDisplayState, splitSentenceAtBlank } from "@/features/grammar/exercise-text"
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
 * 選択肢は order（表示の位置ごとの元の番号）の順に出し、選ぶ・正誤を照らすのは元の番号で行う。
 * onSelect を渡さない（採点の後・送信中）と押せない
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
  const sentence = splitSentenceAtBlank(exercise.sentence)
  const { answeredIndex, blankChoice, blankTone, correctIndex } = buildChoiceAnswerView({ choices: exercise.choices, feedback, selectedIndex })

  return (
    <div className="mt-4">
      {sentence ? (
        <p className="font-reading text-[18px] leading-relaxed text-fg" lang="en">
          <GrammarInlineText text={sentence.before} />
          <span className={`mx-1 inline-block min-w-[5ch] border-b-2 px-1 text-center ${BLANK_TONE_CLASS[blankTone]}`}>
            {blankChoice === null ? <span className="sr-only">空所</span> : <GrammarInlineText text={blankChoice} />}
          </span>
          <GrammarInlineText text={sentence.after} />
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
                state={resolveChoiceDisplayState({ answeredIndex, choiceIndex, correctIndex, selectedIndex })}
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

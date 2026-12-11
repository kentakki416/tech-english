import type { AttemptQuestion } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Keycap } from "@/components/ui/Keycap"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { defineClassNames } from "@/libs/class-names"

import { QuestionTranslationToggle } from "./QuestionTranslationToggle"

const CHOICE_LETTERS = ["A", "B", "C", "D"]

const MOVE_BUTTON_CLASS = defineClassNames(`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-40 ${TAP_TARGET_CLASS}`)

/**
 * 解答中の設問の区画。設問の番号のボタン（回答済みには印）・今の設問の問いと選択肢 A〜D・前後の設問へのボタンを表示する。
 * 番号と前後のボタンで onMove、選択肢で onChoose、「訳」で onToggleTranslation を呼び、和訳を出している設問は問いと選択肢の和訳も表示する
 */
export function QuestionPanel({
  answers,
  currentIndex,
  isLabelVisible = true,
  questions,
  translatedQuestionIds,
  onChoose,
  onMove,
  onToggleTranslation,
}: {
  /**
   * 設問 ID → 選んだ選択肢の添字
   */
  answers: Record<number, number>
  currentIndex: number
  isLabelVisible?: boolean
  questions: AttemptQuestion[]
  translatedQuestionIds: Set<number>
  onChoose: (questionId: number, choiceIndex: number) => void
  onMove: (index: number) => void
  onToggleTranslation: (questionId: number) => void
}) {
  const question = questions[currentIndex]
  if (!question) return null
  const isTranslated = question.prompt_ja !== null && translatedQuestionIds.has(question.id)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-line px-4 py-3">
        {isLabelVisible && <span className="mr-2 text-xs text-fg-muted">設問</span>}
        {questions.map((listedQuestion, index) => {
          const isAnswered = answers[listedQuestion.id] !== undefined
          return (
            <button
              key={listedQuestion.id}
              aria-current={index === currentIndex ? "step" : undefined}
              aria-label={`Q${index + 1}${isAnswered ? "（回答済み）" : ""}`}
              className={`grid h-8 w-11 place-items-center rounded-md text-sm tabular-nums transition-colors ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS} ${
                index === currentIndex ? "bg-raised text-fg ring-1 ring-line-strong" : "text-fg-muted hover:bg-raised hover:text-fg"
              }`}
              onClick={() => onMove(index)}
              type="button"
            >
              {index + 1}
              <span aria-hidden className={`absolute bottom-1 size-1 rounded-full ${isAnswered ? "bg-select" : "bg-transparent"}`} />
            </button>
          )
        })}
      </div>

      {/**
        * 設問を移ったら先頭から読めるよう、設問ごとにスクロールの位置を作り直す
        */}
      <div key={question.id} className="flex-1 overflow-y-auto px-5 py-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-fg-muted">Q{currentIndex + 1}</p>
          {question.prompt_ja !== null && (
            <QuestionTranslationToggle isTranslated={isTranslated} onToggle={() => onToggleTranslation(question.id)} />
          )}
        </div>
        <h2 className="mt-2 font-reading text-[17px] leading-relaxed text-fg">{question.prompt}</h2>
        {isTranslated && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted">{question.prompt_ja}</p>}
        <ul className="mt-5 space-y-2.5">
          {question.choices.map((choice, choiceIndex) => {
            const isSelected = answers[question.id] === choiceIndex
            return (
              <li key={choiceIndex}>
                <button
                  aria-pressed={isSelected}
                  className={`flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${FOCUS_RING_CLASS} ${
                    isSelected ? "border-select bg-select-wash shadow-[0_3px_0_var(--color-select-deep)]" : "border-line hover:border-line-strong hover:bg-raised"
                  }`}
                  onClick={() => onChoose(question.id, choiceIndex)}
                  type="button"
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-md border font-code text-xs ${
                      isSelected ? "border-select bg-select text-on-select" : "border-line-strong text-fg-muted"
                    }`}
                  >
                    {CHOICE_LETTERS[choiceIndex]}
                  </span>
                  <span className="flex flex-col pt-px">
                    <span className="font-reading text-[15.5px] leading-snug text-fg">{choice}</span>
                    {isTranslated && question.choices_ja !== null && (
                      <span className="mt-1 font-ui text-[13px] leading-snug text-fg-muted">{question.choices_ja[choiceIndex]}</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-3">
        <button className={MOVE_BUTTON_CLASS} disabled={currentIndex === 0} onClick={() => onMove(currentIndex - 1)} type="button">
          <span className="hidden lg:inline"><Keycap>K</Keycap></span>
          前の設問
        </button>
        <button
          className={MOVE_BUTTON_CLASS}
          disabled={currentIndex === questions.length - 1}
          onClick={() => onMove(currentIndex + 1)}
          type="button"
        >
          次の設問
          <span className="hidden lg:inline"><Keycap>J</Keycap></span>
        </button>
      </div>
    </div>
  )
}

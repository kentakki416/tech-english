import type { AttemptQuestion } from "@repo/api-schema"

import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Keycap } from "@/components/ui/Keycap"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { defineClassNames } from "@/libs/class-names"

import { QuestionTabs } from "./QuestionTabs"
import { QuestionTranslationToggle } from "./QuestionTranslationToggle"

const MOVE_BUTTON_CLASS = defineClassNames(`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-40 ${TAP_TARGET_CLASS}`)

/**
 * 解答中の設問の区画。今の設問の問いと選択肢 A〜D を表示し、isNavigationVisible のときは設問の番号のボタン（回答済みには印）と前後の設問へのボタンも表示する。
 * 番号と前後のボタンで onMove、選択肢で onChoose、「訳」で onToggleTranslation を呼び、和訳を出している設問は問いと選択肢の和訳も表示する
 */
export function QuestionPanel({
  answers,
  currentIndex,
  isNavigationVisible = true,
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
  isNavigationVisible?: boolean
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
      {isNavigationVisible && (
        <div className="flex items-center gap-1 border-b border-line px-4 py-3">
          <span className="mr-2 text-xs text-fg-muted">設問</span>
          <QuestionTabs answers={answers} currentIndex={currentIndex} questions={questions} onMove={onMove} />
        </div>
      )}

      {/**
        * 設問を移ったら先頭から読めるよう、設問ごとにスクロールの位置を作り直す。
        * 1024px 未満（下のシート）は上下の余白を詰め、375×667 でも設問と 4 つの選択肢をスクロールせずに見せる
        */}
      <div key={question.id} className="flex-1 overflow-y-auto px-5 py-4 lg:py-6">
        <div className="flex items-start gap-3">
          <h2 className="flex-1 font-reading text-[17px] leading-relaxed text-fg">{question.prompt}</h2>
          {question.prompt_ja !== null && (
            <QuestionTranslationToggle isTranslated={isTranslated} onToggle={() => onToggleTranslation(question.id)} />
          )}
        </div>
        {isTranslated && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted">{question.prompt_ja}</p>}
        <ul className="mt-5 space-y-2.5">
          {question.choices.map((choice, choiceIndex) => (
            <li key={choiceIndex}>
              <ChoiceOption
                index={choiceIndex}
                lang="en"
                state={answers[question.id] === choiceIndex ? "selected" : "default"}
                translation={isTranslated && question.choices_ja !== null ? question.choices_ja[choiceIndex] : undefined}
                onSelect={() => onChoose(question.id, choiceIndex)}
              >
                {choice}
              </ChoiceOption>
            </li>
          ))}
        </ul>
      </div>

      {isNavigationVisible && (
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
      )}
    </div>
  )
}

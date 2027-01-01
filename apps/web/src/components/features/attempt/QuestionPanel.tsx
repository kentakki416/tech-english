import { useEffect, useRef } from "react"

import type { AttemptQuestion } from "@repo/api-schema"

import { PassageInlineText } from "@/components/features/passage/PassageInlineText"
import { ChoiceOption } from "@/components/ui/ChoiceOption"
import { FADE_ABOVE_BAR_CLASS, FADE_ABOVE_BAR_CLEARANCE_CLASS } from "@/components/ui/fade-above-bar-class-name"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Keycap } from "@/components/ui/Keycap"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { defineClassNames } from "@/libs/class-names"

import type { AdvanceDirection } from "./next-unanswered-question"
import { QuestionTabs } from "./QuestionTabs"
import { QuestionTranslationToggle } from "./QuestionTranslationToggle"

/**
 * 送られてきた設問の中身を、後ろの設問は右から、前の設問は左から 16px ずらして出す。動きを減らす設定では切り替えるだけにする
 */
const ENTER_CLASS: Record<AdvanceDirection, string> = defineClassNames({
  backward: "motion-safe:animate-question-enter [--question-enter-x:-16px]",
  forward: "motion-safe:animate-question-enter [--question-enter-x:16px]",
})

const MOVE_BUTTON_CLASS = defineClassNames(`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg-muted hover:bg-raised hover:text-fg ${FOCUS_RING_CLASS} disabled:pointer-events-none disabled:opacity-40 ${TAP_TARGET_CLASS}`)

/**
 * 解答中の設問の区画。今の設問の問いと選択肢 A〜D を表示し、isNavigationVisible のときは設問の番号のボタン（回答済みには印）と前後の設問へのボタンも表示して、
 * 前後のボタンの区画の上に重ねた淡い地で、区画の裏へ続く選択肢の切れ目を淡くする。
 * 番号と前後のボタンで onMove、選択肢で onChoose、「訳」で onToggleTranslation を呼び、和訳を出している設問は問いと選択肢の和訳も表示する。
 * enterDirection を渡すと、設問が替わったときに中身をその向きからずらして出し、問いにフォーカスを移す
 */
export function QuestionPanel({
  answers,
  currentIndex,
  enterDirection = null,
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
  enterDirection?: AdvanceDirection | null
  isNavigationVisible?: boolean
  questions: AttemptQuestion[]
  translatedQuestionIds: Set<number>
  onChoose: (questionId: number, choiceIndex: number) => void
  onMove: (index: number) => void
  onToggleTranslation: (questionId: number) => void
}) {
  const question = questions[currentIndex]
  const questionId = question?.id
  const promptRef = useRef<HTMLHeadingElement>(null)

  /**
   * 送ると押した選択肢が消えてフォーカスが失われるので、送った先の問いへ移す
   */
  useEffect(() => {
    if (enterDirection !== null) promptRef.current?.focus()
  }, [enterDirection, questionId])

  if (!question) return null
  const isTranslated = question.prompt_ja !== null && translatedQuestionIds.has(question.id)

  return (
    <div className="flex h-full flex-col overflow-x-clip">
      {isNavigationVisible && (
        <div className="flex items-center gap-1 border-b border-line px-4 py-3">
          <span className="mr-2 text-xs text-fg-muted">設問</span>
          <QuestionTabs answers={answers} currentIndex={currentIndex} questions={questions} onMove={onMove} />
        </div>
      )}

      {/*
        * 設問を移ったら先頭から読めるよう、設問ごとにスクロールの位置を作り直す。
        * 1024px 未満（下のシート）は上の余白を詰め、375×667 でも設問と選択肢をなるべく多く見せる
        */}
      <div key={question.id} className={`flex-1 overflow-y-auto px-5 pt-4 lg:pt-6 ${FADE_ABOVE_BAR_CLEARANCE_CLASS} ${enterDirection === null ? "" : ENTER_CLASS[enterDirection]}`}>
        <div className="flex items-start gap-3">
          {/**
            * 送った先でフォーカスを受けたときに、何問目に移ったかも読み上げる
            */}
          <h2 ref={promptRef} className={`flex-1 rounded-control font-reading text-[17px] leading-relaxed text-fg ${FOCUS_RING_CLASS}`} tabIndex={-1}>
            <span className="sr-only">{`Q${currentIndex + 1}（${questions.length} 問中）`}</span>
            <PassageInlineText canHangAfter text={question.prompt} />
          </h2>
          {question.prompt_ja !== null && (
            <QuestionTranslationToggle isTranslated={isTranslated} onToggle={() => onToggleTranslation(question.id)} />
          )}
        </div>
        {isTranslated && question.prompt_ja !== null && <p className="mt-1.5 font-ui text-[14px] leading-relaxed text-fg-muted"><PassageInlineText text={question.prompt_ja} /></p>}
        <ul className="mt-5 space-y-2.5">
          {question.choices.map((choice, choiceIndex) => (
            <li key={choiceIndex}>
              <ChoiceOption
                index={choiceIndex}
                lang="en"
                state={answers[question.id] === choiceIndex ? "selected" : "default"}
                translation={isTranslated && question.choices_ja !== null ? <PassageInlineText text={question.choices_ja[choiceIndex]} /> : undefined}
                onSelect={() => onChoose(question.id, choiceIndex)}
              >
                <PassageInlineText canHangAfter text={choice} />
              </ChoiceOption>
            </li>
          ))}
        </ul>
      </div>

      {isNavigationVisible && (
        <div className="relative">
          <span aria-hidden className={`${FADE_ABOVE_BAR_CLASS} from-surface/0 to-surface`} />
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
      )}
    </div>
  )
}

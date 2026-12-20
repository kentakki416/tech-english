"use client"

import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react"

import type { GrammarAnswerResponse, GrammarPublicExercise } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"
import {
  buildGrammarAnswer,
  describeGrammarAnswer,
  describeMissingAnswer,
  EMPTY_EXERCISE_DRAFT,
  type ExerciseDraft,
} from "@/features/grammar/exercise-text"
import { useSoundEffects } from "@/libs/sound-effects"

import { ChoiceExercise } from "./ChoiceExercise"
import { SELF_ACTIVATING_SELECTOR, TEXT_FIELD_SELECTOR } from "./exercise-shortcut-targets"
import { ExerciseFeedback } from "./ExerciseFeedback"
import { ExercisePrompt } from "./ExercisePrompt"
import { FillBlankExercise } from "./FillBlankExercise"
import { ReorderExercise, type ReorderExerciseHandle } from "./ReorderExercise"
import type { SendStatus } from "./use-exercise-session"

/**
 * 1 問のカードに、問い・問題の種類ごとの答える部品・「答える」のボタン（答えられないときはその理由）を出し、答えの途中の値（選んだ選択肢・並べた語・入力）を持つ。
 * 「答える」で onSubmit を呼び、採点が返ると下に正誤の帯を、送れなかったら「もう一度送る」（onResend）を出す。ショートカット（1〜4・Enter・Backspace・Esc）はカードの中だけで受ける
 */
export function ExerciseView({
  choiceOrder,
  exercise,
  feedback,
  isNextPrimary,
  isRetry,
  nextLabel,
  sendStatus,
  shouldFocusPrompt,
  onNext,
  onResend,
  onSubmit,
}: {
  /**
   * 表示の位置ごとの元の番号（4 択だけ。ほかは空）
   */
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  feedback: Feedback | null
  isNextPrimary: boolean
  isRetry: boolean
  nextLabel: string
  sendStatus: SendStatus
  shouldFocusPrompt: boolean
  onNext: () => void
  onResend: () => void
  onSubmit: (answer: GrammarAnswerResponse) => void
}) {
  const sound = useSoundEffects()
  const [draft, setDraft] = useState<ExerciseDraft>(EMPTY_EXERCISE_DRAFT)
  const [isHintOpen, setIsHintOpen] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const submitButtonRef = useRef<HTMLButtonElement>(null)
  const reorderRef = useRef<ReorderExerciseHandle>(null)
  const resendButtonRef = useRef<HTMLButtonElement>(null)
  const missingAnswerReasonRef = useRef<HTMLParagraphElement>(null)
  /**
   * 並べ替えで最後の語を置いた後に「答える」へフォーカスを移す。ボタンが押せるようになる描き直しの後で移すので ref に残す
   */
  const shouldFocusSubmitRef = useRef(false)
  const missingAnswerReasonId = useId()
  const answer = buildGrammarAnswer(exercise, draft)
  const isLocked = feedback !== null || sendStatus !== "idle"

  useEffect(() => {
    if (shouldFocusPrompt && feedback === null) headingRef.current?.focus()
  }, [feedback, shouldFocusPrompt])

  /**
   * 送信中に「答える」が押せなくなってフォーカスが外れるので、送れなかったら「もう一度送る」へ移す
   */
  useEffect(() => {
    if (sendStatus === "failed") resendButtonRef.current?.focus()
  }, [sendStatus])

  useEffect(() => {
    if (!shouldFocusSubmitRef.current || answer === null) return
    shouldFocusSubmitRef.current = false
    submitButtonRef.current?.focus()
  })

  /**
   * 組み立てた答えを onSubmit に渡し、ヒントを閉じる。送信中・採点の後は何もせず、答えがそろっていなければ送らない（穴埋めは答えられない理由の行までスクロールする）
   */
  const submit = () => {
    if (isLocked) return
    if (answer === null) {
      /**
       * 穴埋めは入力欄の中で Enter を押すので、答えられない理由が画面の外（375px では下のタブの裏）にあると何も起きないように見える。
       * 4 択・並べ替えは選ぶ前の Enter で問いの見出しを画面の外へ送らないよう、スクロールしない
       */
      if (exercise.type === "fill_blank") missingAnswerReasonRef.current?.scrollIntoView({ block: "nearest" })
      return
    }
    setIsHintOpen(false)
    onSubmit(answer)
  }

  /**
   * 4 択の選択肢（元の番号）を選んだ値にして、選ぶ音を鳴らす。送信中・採点の後は何もしない
   */
  const selectChoice = (choiceIndex: number) => {
    /**
     * 送信中も選択肢はボタンのまま残し（押せない部品に替えると、Enter で答えた選択肢からフォーカスが外れる）、選び直しだけを止める
     */
    if (isLocked) return
    setDraft(previous => ({ ...previous, choiceIndex }))
    sound.playChoice()
  }

  /**
   * 並べ替えの欄に置いた語の並びを持ち直す。語が増えたら選ぶ音を鳴らし、全部の語を置いたら次の描き直しで「答える」へフォーカスを移す印を付ける
   */
  const changePlaced = (placed: number[]) => {
    if (placed.length > draft.placed.length) sound.playChoice()
    shouldFocusSubmitRef.current = exercise.type === "reorder" && placed.length === exercise.tokens.length
    setDraft(previous => ({ ...previous, placed }))
  }

  /**
   * カードの中で押したキーをショートカットにする。Esc で開いたヒントを閉じ、入力欄の外では、数字で表示の位置の選択肢を選んでそこへフォーカスを移し、
   * Backspace で並べ替えの最後の語を戻し、Enter で答える（帯が出ていれば onNext を呼ぶ）。変換中・修飾キー付きのキーは扱わず、ボタンなどの上の Enter は、選んだ選択肢の上を除いてその要素の働きに任せる
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
    if (!(event.target instanceof HTMLElement)) return
    const { target } = event
    if (event.key === "Escape" && isHintOpen) {
      setIsHintOpen(false)
      return
    }
    if (target.matches(TEXT_FIELD_SELECTOR)) return
    if (exercise.type === "choice" && /^[1-9]$/.test(event.key)) {
      const position = Number(event.key) - 1
      const choiceIndex = choiceOrder[position]
      if (choiceIndex === undefined || isLocked) return
      event.preventDefault()
      selectChoice(choiceIndex)
      /**
       * 選んだ選択肢へフォーカスを移し、続けて Enter で答えられるようにする（ほかの選択肢の上の Enter はそれを選び直すため）
       */
      event.currentTarget.querySelectorAll<HTMLButtonElement>("li > button[aria-pressed]")[position]?.focus()
      return
    }
    if (event.key === "Backspace" && exercise.type === "reorder" && !isLocked && draft.placed.length > 0) {
      event.preventDefault()
      reorderRef.current?.removeLast()
      return
    }
    if (event.key !== "Enter") return
    /**
     * 選んだ選択肢の上の Enter は、選び直しではなく答えにする（選ぶ → もう一度 Enter で答える）
     */
    const isSelectedChoice = !feedback && target.getAttribute("aria-pressed") === "true"
    if (target.closest(SELF_ACTIVATING_SELECTOR) && !isSelectedChoice) return
    event.preventDefault()
    if (feedback) onNext()
    else submit()
  }

  return (
    /**
     * ショートカットはカードの中だけで受け、本文を読んでいるときのキーを奪わない
     */
    <div onKeyDown={handleKeyDown}>
      <ExercisePrompt
        exercise={exercise}
        headingRef={headingRef}
        isAnswered={feedback !== null}
        isHintOpen={isHintOpen}
        isRetry={isRetry}
        onHintToggle={() => setIsHintOpen(isOpen => !isOpen)}
      />
      {exercise.type === "choice" && (
        <ChoiceExercise
          exercise={exercise}
          feedback={feedback}
          order={choiceOrder}
          selectedIndex={draft.choiceIndex}
          onSelect={feedback ? undefined : selectChoice}
        />
      )}
      {exercise.type === "reorder" && (
        <ReorderExercise ref={reorderRef} exercise={exercise} feedback={feedback} placed={draft.placed} onPlacedChange={isLocked ? undefined : changePlaced} />
      )}
      {exercise.type === "fill_blank" && (
        <FillBlankExercise
          describedById={answer === null && draft.text !== "" ? missingAnswerReasonId : undefined}
          exercise={exercise}
          feedback={feedback}
          text={draft.text}
          onSubmitRequest={feedback ? onNext : submit}
          onTextChange={isLocked ? undefined : text => setDraft(previous => ({ ...previous, text }))}
        />
      )}
      <p className="sr-only" role="status">
        {feedback && `${feedback.result.is_correct ? "正解" : "不正解"}。正しい答えは ${describeGrammarAnswer({ answer: feedback.result.correct_answer, choiceOrder, exercise })} です`}
      </p>
      {feedback ? (
        <ExerciseFeedback choiceOrder={choiceOrder} exercise={exercise} feedback={feedback} isNextPrimary={isNextPrimary} nextLabel={nextLabel} onNext={onNext} />
      ) : sendStatus === "failed" ? (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-control border border-wrong px-4 py-3" role="alert">
          <p className="text-sm text-fg">送れませんでした。通信を確かめてもう一度送ってください</p>
          <Button ref={resendButtonRef} size="sm" variant="secondary" onClick={onResend}>もう一度送る</Button>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            ref={submitButtonRef}
            aria-describedby={answer === null ? missingAnswerReasonId : undefined}
            className="w-full sm:w-auto"
            disabled={answer === null}
            isBusy={sendStatus === "sending"}
            size="md"
            variant="primary"
            onClick={submit}
          >
            答える
            <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
          </Button>
          {answer === null && <p ref={missingAnswerReasonRef} className="text-[13px] text-fg-muted" id={missingAnswerReasonId}>{describeMissingAnswer(exercise, draft)}</p>}
        </div>
      )}
    </div>
  )
}

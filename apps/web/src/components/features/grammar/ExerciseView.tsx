"use client"

import { type KeyboardEvent, type RefObject, useEffect, useId, useRef, useState } from "react"

import type { GrammarAnswerResponse, GrammarPublicExercise } from "@repo/api-schema"

import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { calculateRevealScroll } from "@/components/features/navigation/sticky-bar-geometry"
import { Button } from "@/components/ui/Button"
import { Keycap } from "@/components/ui/Keycap"
import { describeCorrectStreakAnnouncement, shouldShowCorrectStreak } from "@/features/grammar/correct-streak"
import type { ExerciseFeedback as Feedback } from "@/features/grammar/exercise-flow"
import {
  buildGrammarAnswer,
  describeAnswerResultAnnouncement,
  describeMissingAnswer,
  EMPTY_EXERCISE_DRAFT,
  type ExerciseDraft,
} from "@/features/grammar/exercise-text"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

import { ChoiceExercise } from "./ChoiceExercise"
import { SELF_ACTIVATING_SELECTOR, TEXT_FIELD_SELECTOR } from "./exercise-shortcut-targets"
import { ExerciseFeedback, resolveFeedbackFootClassName } from "./ExerciseFeedback"
import { ExercisePrompt } from "./ExercisePrompt"
import { FillBlankExercise } from "./FillBlankExercise"
import { ReorderExercise, type ReorderExerciseHandle } from "./ReorderExercise"
import type { SendStatus } from "./use-exercise-session"

/**
 * Tailwind の max-sm と同じ幅
 */
const STICKY_BAR_MEDIA_QUERY = "(width < 40rem)"

/**
 * 正誤の帯が出てから「次へ」を受け付けるまでの時間（ms）。「次へ」は「答える」と同じ場所に出るので、続けて 2 回押しても解説を読まずに進まないようにする
 */
const NEXT_LOCK_MS = 400

/**
 * 要素の上下の scroll-margin を px で返す（読めない値は 0）
 */
const readScrollMargins = (element: Element) => {
  const style = getComputedStyle(element)
  return { bottom: Number.parseFloat(style.scrollMarginBottom) || 0, top: Number.parseFloat(style.scrollMarginTop) || 0 }
}

/**
 * 送り先の要素（advanceTarget）の上端から「答える」（submitButton）の下端までが、送り先の要素の scroll-margin-top の位置（上に張り付いたバーがあればその下）と画面の下端の間に入っていれば true を返す
 */
const isAdvanceRangeInView = ({ advanceTarget, submitButton }: { advanceTarget: HTMLElement, submitButton: HTMLElement }) =>
  advanceTarget.getBoundingClientRect().top >= readScrollMargins(advanceTarget).top
  && submitButton.getBoundingClientRect().bottom <= window.innerHeight

/**
 * 正誤の帯（band）を、下に張り付いた区画の上まで画面に入れる。自分の答えと正解（4 択は答えた選択肢と正解の選択肢の行のうち上にある方、ほかは答えの欄）が
 * 上のバーの裏に入るほどは送らない
 */
const revealFeedbackBand = ({ answerArea, band }: { answerArea: HTMLElement, band: HTMLElement }) => {
  const choiceRowTops = Array.from(answerArea.querySelectorAll("[data-user-choice], [data-correct-choice]"), row => row.getBoundingClientRect().top)
  // 上下に張り付いたバー・区画の高さは、AppShell が本文の要素に付ける scroll-margin から読む
  const distance = calculateRevealScroll({
    coverTop: window.innerHeight - readScrollMargins(band).bottom,
    keepTop: choiceRowTops.length > 0 ? Math.min(...choiceRowTops) : answerArea.getBoundingClientRect().top,
    revealBottom: band.getBoundingClientRect().bottom,
    topEdge: readScrollMargins(answerArea).top,
  })
  if (distance > 0) window.scrollBy({ behavior: readPrefersReducedMotion() ? "auto" : "smooth", top: distance })
}

/**
 * 1 問のカードに、問い・問題の種類ごとの答える部品・「答える」のボタン（答えられないときはその理由）を出し、答えの途中の値（選んだ選択肢・並べた語・入力）を持つ。
 * 「答える」で onSubmit を呼び、採点が返ると答えの下に正誤の帯を出して画面に入れ、「答える」の場所を「次へ」（nextLabel。押すと onNext）に替える。
 * 続けて正解した数（correctStreak）が出し始める数に届いていれば、帯に「N 連続」の札を出し、答えた直後の読み上げにも「N 問連続で正解です」を続ける。
 * 送れなかったら「もう一度送る」（onResend）を出す。「答える」「次へ」の区画は 640px 未満で下のタブの上に張り付く。
 * 前の問題から進んできたとき（shouldFocusPrompt）は、問いの見出しにフォーカスを移し、advanceScrollTargetRef の要素をその scroll-margin-top の位置（上に張り付いたバーがあればそのすぐ下）へ送る
 * （640px 以上は、その要素から「答える」までが画面に入っていなければ）。ショートカット（1〜4・Enter・Backspace・Esc）はカードの中だけで受ける
 */
export function ExerciseView({
  advanceScrollTargetRef,
  choiceOrder,
  correctStreak,
  exercise,
  feedback,
  isRetry,
  nextLabel,
  sendStatus,
  shouldFocusPrompt,
  onNext,
  onResend,
  onSubmit,
}: {
  advanceScrollTargetRef: RefObject<HTMLElement | null>
  /**
   * 表示の位置ごとの元の番号（4 択だけ。ほかは空）
   */
  choiceOrder: readonly number[]
  /**
   * 続けて正解した数（帯が出ている間は、答えた問題を含む）
   */
  correctStreak: number
  exercise: GrammarPublicExercise
  feedback: Feedback | null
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
  const answerAreaRef = useRef<HTMLDivElement>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const submitButtonRef = useRef<HTMLButtonElement>(null)
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const nextAreaRef = useRef<HTMLDivElement>(null)
  const reorderRef = useRef<ReorderExerciseHandle>(null)
  const resendButtonRef = useRef<HTMLButtonElement>(null)
  const missingAnswerReasonRef = useRef<HTMLParagraphElement>(null)
  const feedbackShownAtRef = useRef<number | null>(null)
  /**
   * 並べ替えで最後の語を置いた後に「答える」へフォーカスを移す。ボタンが押せるようになる描き直しの後で移すので ref に残す
   */
  const shouldFocusSubmitRef = useRef(false)
  const missingAnswerReasonId = useId()
  const answer = buildGrammarAnswer(exercise, draft)
  const isAnswered = feedback !== null
  const isLocked = isAnswered || sendStatus !== "idle"
  // 帯の札と読み上げの「N 問連続で正解です」は同じ条件で出すので、ここで 1 回だけ決める
  const shownCorrectStreak = isAnswered && shouldShowCorrectStreak(correctStreak) ? correctStreak : null

  useEffect(() => {
    if (!shouldFocusPrompt || isAnswered) return
    // フォーカスで送る位置はブラウザ任せ（Chrome は見出しが画面に入っていれば送らず、入っていなければ画面の中ほどへ送る）で、決まった位置に来ないので、
    // 送り先の要素を scroll-margin-top の位置（上に張り付いたバーがあればその下）へ送る。
    // 見出しが下の区画の裏にあると、フォーカスで区画の上へ送る処理（BottomActionBar の focusin）が動き、送り先への送りを途中で止めるので、先にフォーカスを移してから最後に送る
    headingRef.current?.focus({ preventScroll: true })
    const advanceTarget = advanceScrollTargetRef.current
    // 640px 以上は下に張り付く区画が無いので、送り先から「答える」までが画面に入っていれば、読んでいた位置を動かさない
    if (
      advanceTarget
      && submitButtonRef.current
      && !window.matchMedia(STICKY_BAR_MEDIA_QUERY).matches
      && isAdvanceRangeInView({ advanceTarget, submitButton: submitButtonRef.current })
    ) return
    advanceTarget?.scrollIntoView({ behavior: readPrefersReducedMotion() ? "auto" : "smooth", block: "start" })
  }, [advanceScrollTargetRef, isAnswered, shouldFocusPrompt])

  useEffect(() => {
    if (!isAnswered) return
    feedbackShownAtRef.current = Date.now()
    nextButtonRef.current?.focus({ preventScroll: true })
    if (window.matchMedia(STICKY_BAR_MEDIA_QUERY).matches) {
      // 「次へ」は張り付いて見えているので、解説を読めるよう帯の方を入れる
      if (answerAreaRef.current && bandRef.current) revealFeedbackBand({ answerArea: answerAreaRef.current, band: bandRef.current })
      return
    }
    // 640px 以上は区画が張り付かないので、帯に続く「次へ」と下の余白まで見せる。帯を送らないのは、解説が長く帯が画面より高いと、
    // 帯の上端に合わせて送られ「次へ」が画面の外に出るため
    nextAreaRef.current?.scrollIntoView({ block: "nearest" })
  }, [isAnswered])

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
   * onNext を呼んで次の問題へ進む。正誤の帯が出てから NEXT_LOCK_MS の間は何もしない
   */
  const goNext = () => {
    const shownAt = feedbackShownAtRef.current
    if (shownAt === null || Date.now() - shownAt < NEXT_LOCK_MS) return
    onNext()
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
   * Backspace で並べ替えの最後の語を戻し、Enter で答える（帯が出ていれば「次へ」と同じく進む）。変換中・修飾キー付きのキーは扱わず、ボタンなどの上の Enter は、選んだ選択肢の上を除いてその要素の働きに任せる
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
    if (feedback) goNext()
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
      <div ref={answerAreaRef}>
        {exercise.type === "choice" && (
          <ChoiceExercise
            exercise={exercise}
            feedback={feedback}
            isJustGraded={feedback !== null}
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
            onSubmitRequest={feedback ? goNext : submit}
            onTextChange={isLocked ? undefined : text => setDraft(previous => ({ ...previous, text }))}
          />
        )}
      </div>
      <p className="sr-only" role="status">
        {feedback && describeAnswerResultAnnouncement({ choiceOrder, exercise, result: feedback.result })}
        {shownCorrectStreak !== null && `。${describeCorrectStreakAnnouncement(shownCorrectStreak)}`}
      </p>
      {feedback && <ExerciseFeedback bandRef={bandRef} choiceOrder={choiceOrder} correctStreak={shownCorrectStreak} exercise={exercise} feedback={feedback} />}
      {/*
        * 640px 未満は「答える」「次へ」を同じ区画に入れて下のタブの上に張り付かせ、指を画面の下から動かさずに選ぶ・答える・次へを続けられるようにする。
        * カードの左右の余白の分だけ広げて端まで地を敷く
        */}
      <BottomActionBar className={`max-sm:-mx-5 max-sm:px-5 ${feedback ? `max-sm:mt-5 ${resolveFeedbackFootClassName(feedback.result.is_correct)}` : "mt-5"}`}>
        {feedback ? (
          <div ref={nextAreaRef} className="sm:py-4">
            <Button ref={nextButtonRef} className="w-full sm:w-auto" size="md" variant="primary" onClick={goNext}>
              {nextLabel}
              <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
            </Button>
          </div>
        ) : sendStatus === "failed" ? (
          <div className="flex flex-wrap items-center gap-3 rounded-control border border-wrong px-4 py-3" role="alert">
            <p className="text-sm text-fg">送れませんでした。通信を確かめてもう一度送ってください</p>
            <Button ref={resendButtonRef} className="max-sm:w-full" size="sm" variant="secondary" onClick={onResend}>もう一度送る</Button>
          </div>
        ) : (
          // 640px 未満は「答える」が幅いっぱいで答えられない理由が次の行に折れるので、理由を上の行に回す。選ぶと理由が消えても、「答える」が「次へ」と同じ高さから動かない
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:flex-wrap-reverse">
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
      </BottomActionBar>
    </div>
  )
}

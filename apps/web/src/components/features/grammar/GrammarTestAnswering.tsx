"use client"

import { useEffect, useEffectEvent, useId, useRef, useState } from "react"

import type { GetGrammarTestResponse, SubmitGrammarTestRequest, SubmitGrammarTestResponse } from "@repo/api-schema"

import type { SubmitGrammarTestActionResult } from "@/app/grammar/[chapterKey]/test/actions"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { Button } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { Keycap } from "@/components/ui/Keycap"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildGrammarAnswer, describeMissingAnswer, type ExerciseDraft, restoreExerciseDraft } from "@/features/grammar/exercise-text"
import {
  buildTestSubmitAnswers,
  canSubmitGrammarTest,
  clampTestIndex,
  countAnsweredTestExercises,
  describeTestSubmitBlocker,
  findFirstUnansweredIndex,
  findTestAnswer,
  type GrammarTestAnswers,
  updateTestAnswer,
} from "@/features/grammar/test-flow"
import { clearGrammarTestProgress, writeGrammarTestProgress } from "@/features/grammar/test-progress-storage"
import { useSoundEffects } from "@/libs/sound-effects"
import { useActiveSeconds } from "@/libs/use-active-seconds"

import { ChoiceExercise } from "./ChoiceExercise"
import { SELF_ACTIVATING_SELECTOR, TEXT_FIELD_SELECTOR } from "./exercise-shortcut-targets"
import { ExercisePrompt } from "./ExercisePrompt"
import { FillBlankExercise } from "./FillBlankExercise"
import { GrammarTestTopBar } from "./GrammarTestTopBar"
import { ReorderExercise, type ReorderExerciseHandle } from "./ReorderExercise"

export type GrammarTestSessionStart = {
  activeSeconds: number
  answers: GrammarTestAnswers
  clientActivityId: string
  currentIndex: number
  /**
   * 端末の保存に添える、受け始めたときの問題（`buildGrammarTestFingerprint`）。答えはこの問題に対するものなので、受けている間に新しい問題で描き直されても替えない（新しい印で保存すると、読み込み直したときに今の問題に合わない答えで「続きから」が出る）
   */
  exercisesFingerprint: string
  /**
   * 前に採点を送って、成否が分からないまま閉じた
   */
  isSubmitPending: boolean
}

export type GrammarTestSubmitted = {
  activeSeconds: number
  response: SubmitGrammarTestResponse
}

type SubmitStatus = "failed" | "idle" | "invalid" | "sending"

const CHOICE_KEY_PATTERN = /^[1-4]$/

const NUMBER_TAB_CLASS = `relative grid size-11 shrink-0 place-items-center rounded-control border font-display text-sm font-extrabold tabular-nums disabled:cursor-default ${FOCUS_RING_CLASS}`

/**
 * 章末テストで答えている画面。番号のタブ・問題のカード・前後と採点のボタンを出し、正誤は出さずに答えるたびに端末へ保存して、全問そろえば採点に送る（通れば onSubmitted に渡す）。
 * ショートカット（1〜4・J / K・Enter・Backspace）を画面全体で受け、入力欄の中の打鍵は奪わない
 */
export function GrammarTestAnswering({
  chapterHref,
  choiceOrders,
  start,
  storageKey,
  test,
  title,
  onSubmit,
  onSubmitted,
}: {
  chapterHref: string
  choiceOrders: ReadonlyMap<string, readonly number[]>
  start: GrammarTestSessionStart
  storageKey: string
  /**
   * 問題が 1 問以上あること
   */
  test: GetGrammarTestResponse
  title: string
  onSubmit: (input: SubmitGrammarTestRequest) => Promise<SubmitGrammarTestActionResult>
  onSubmitted: (submitted: GrammarTestSubmitted) => void
}) {
  const { exercises } = test
  const exerciseKeys = exercises.map(exercise => exercise.key)
  const [answers, setAnswers] = useState<GrammarTestAnswers>(start.answers)
  const [currentIndex, setCurrentIndex] = useState(() => clampTestIndex(start.currentIndex, exercises.length))
  const currentExercise = exercises[currentIndex]
  /**
   * 問題ごとの答えの途中の値。並べ替えを全部置く前に問題を移っても、戻ると置いた語が残るように持つ（答えにならない値なので端末には保存しない）
   */
  const [drafts, setDrafts] = useState<ReadonlyMap<string, ExerciseDraft>>(() => new Map())
  const draft = drafts.get(currentExercise.key) ?? restoreExerciseDraft(currentExercise, findTestAnswer(answers, currentExercise.key))
  /**
   * 空の欄は番号のタブで未回答と分かるので、打ったのに答えにならないときだけ理由を出す
   */
  const fillBlankReason = currentExercise.type === "fill_blank" && draft.text !== "" && findTestAnswer(answers, currentExercise.key) === undefined
    ? describeMissingAnswer(currentExercise, draft)
    : null
  const [isHintOpen, setIsHintOpen] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>(start.isSubmitPending ? "failed" : "idle")
  const activeSeconds = useActiveSeconds({ initialSeconds: start.activeSeconds, isRunning: submitStatus !== "sending" })
  const sound = useSoundEffects()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const reorderRef = useRef<ReorderExerciseHandle>(null)
  const retryRef = useRef<HTMLButtonElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  /**
   * 問題を移ったら問いの見出しへフォーカスを移す（最初に描いたときも）。描き直しの後で移すので ref に残す
   */
  const shouldFocusHeadingRef = useRef(true)
  /**
   * 採点が通った後と、問題が更新されて採点できなかった後は、残っていた保存の Effect が端末に書き戻さないようにする
   */
  const isSavingStoppedRef = useRef(false)
  const submitBlockerId = useId()
  const fillBlankReasonId = useId()
  const fillBlankReasonRef = useRef<HTMLParagraphElement>(null)
  const isSending = submitStatus === "sending"
  /**
   * 送れなかった後も答えを変えさせない。送り直しは同じ client_activity_id なので、1 回目が api に届いていれば 1 回目の答えで採点されるため
   */
  const isAnswerLocked = isSending || submitStatus === "failed"
  const isLastExercise = currentIndex === exercises.length - 1
  const canSubmit = canSubmitGrammarTest(exerciseKeys, answers)
  const submitBlocker = describeTestSubmitBlocker(exerciseKeys, answers)
  const firstUnansweredIndex = findFirstUnansweredIndex(exerciseKeys, answers)
  const choiceOrder = choiceOrders.get(currentExercise.key) ?? []

  useEffect(() => {
    if (!shouldFocusHeadingRef.current) return
    shouldFocusHeadingRef.current = false
    headingRef.current?.focus()
    tabRefs.current[currentIndex]?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [currentIndex])

  /**
   * 何も答えていないときは保存を消す（「続きから」を 0 問で出さない）
   */
  useEffect(() => {
    if (isSavingStoppedRef.current) return
    if (Object.keys(answers).length === 0) {
      clearGrammarTestProgress(storageKey, start.clientActivityId)
      return
    }
    writeGrammarTestProgress(storageKey, {
      activeSeconds,
      answers,
      clientActivityId: start.clientActivityId,
      currentIndex,
      exercisesFingerprint: start.exercisesFingerprint,
      isSubmitPending: isAnswerLocked,
      savedAt: Date.now(),
    })
  }, [activeSeconds, answers, currentIndex, isAnswerLocked, start.clientActivityId, start.exercisesFingerprint, storageKey])

  /**
   * 送信中に「採点する」が押せなくなってフォーカスが外れるので、送れなかったら「もう一度送る」へ移す
   */
  useEffect(() => {
    if (submitStatus === "failed" || submitStatus === "invalid") retryRef.current?.focus()
  }, [submitStatus])

  /**
   * 指定した番号の問題へ移ってヒントを閉じ、描き直した後に問いの見出しへフォーカスを移す。送信中・範囲の外・今の問題を指したときは何もしない
   */
  const moveToExercise = (index: number) => {
    if (isSending || index < 0 || index >= exercises.length || index === currentIndex) return
    shouldFocusHeadingRef.current = true
    setCurrentIndex(index)
    setIsHintOpen(false)
  }

  /**
   * 今の問題の答えの途中の値を替え、そこから作った答えを答えの一覧に入れる（答えにならない値なら一覧から消す）
   */
  const changeDraft = (next: ExerciseDraft) => {
    setDrafts(previous => new Map(previous).set(currentExercise.key, next))
    setAnswers(previous => updateTestAnswer(previous, currentExercise.key, buildGrammarAnswer(currentExercise, next)))
  }

  /**
   * 4 択の選択肢を選んで答えにし、選ぶ音を鳴らす。送信中と送れなかった後は何もしない
   */
  const selectChoice = (choiceIndex: number) => {
    /**
     * 送信中も選択肢はボタンのまま残し（押せない部品に替えると、Enter で採点した選択肢からフォーカスが外れる）、選び直しだけをここで止める
     */
    if (isAnswerLocked) return
    changeDraft({ ...draft, choiceIndex })
    sound.playChoice()
  }

  /**
   * 並べ替えで置いた語の並びを替えて答えにする。語を置いて増えたときだけ選ぶ音を鳴らす
   */
  const changePlacedTokens = (placed: number[]) => {
    if (placed.length > draft.placed.length) sound.playChoice()
    changeDraft({ ...draft, placed })
  }

  /**
   * 全問の答えを採点に送る。送る前に送信中として端末へ保存し、採点が通れば保存を消して onSubmitted に渡す。
   * 問題が更新されていた（invalid）ときは保存を消し、通らなかったときは結果（invalid・failed）を画面に出す。送信中と全問そろっていないときは何もしない
   */
  const submitAnswers = async () => {
    if (isSending || !canSubmitGrammarTest(exerciseKeys, answers)) return
    setSubmitStatus("sending")
    const submittedSeconds = activeSeconds
    /**
     * 送る前に端末へ書き、応答を待つ間に閉じても、続きから同じ答えで送り直させる
     */
    writeGrammarTestProgress(storageKey, {
      activeSeconds: submittedSeconds,
      answers,
      clientActivityId: start.clientActivityId,
      currentIndex,
      exercisesFingerprint: start.exercisesFingerprint,
      isSubmitPending: true,
      savedAt: Date.now(),
    })
    const result = await onSubmit({
      active_seconds: submittedSeconds,
      answers: buildTestSubmitAnswers(exerciseKeys, answers),
      client_activity_id: start.clientActivityId,
    }).catch((): SubmitGrammarTestActionResult => ({ status: "failed" }))
    if (result.status === "invalid") {
      isSavingStoppedRef.current = true
      clearGrammarTestProgress(storageKey, start.clientActivityId)
    }
    if (result.status !== "submitted") {
      setSubmitStatus(result.status)
      return
    }
    isSavingStoppedRef.current = true
    clearGrammarTestProgress(storageKey, start.clientActivityId)
    onSubmitted({ activeSeconds: submittedSeconds, response: result.response })
  }

  /**
   * 次の問題へ進み、最後の問題では採点に送る（全問そろっていなければ送らない）。今の問題に答えていなければ進まず、答えにならない理由が出ていればそれを画面に入れる
   */
  const advanceOrSubmit = () => {
    if (findTestAnswer(answers, currentExercise.key) === undefined) {
      /**
       * 640px 未満は下端に張り付く前後のボタンの区画があり、入力欄の下の理由がその裏に入ることがある
       */
      fillBlankReasonRef.current?.scrollIntoView({ block: "nearest" })
      return
    }
    if (isLastExercise) void submitAnswers()
    else moveToExercise(currentIndex + 1)
  }

  /**
   * 押したキーをショートカットとして扱う。J / K で前後の問題へ移り、4 択では 1〜4 で選んでその選択肢にフォーカスを移し、並べ替えでは Backspace で最後に置いた語を戻し、
   * Enter で次へ進む（最後の問題では採点に送る）。IME の変換中・修飾キー付き・送信中・入力欄の中のキーは扱わない
   */
  const applyKeyboardShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || isSending) return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (target && (target.isContentEditable || target.matches(TEXT_FIELD_SELECTOR))) return
    const key = event.key.toLowerCase()
    if (key === "j" || key === "k") {
      event.preventDefault()
      moveToExercise(currentIndex + (key === "j" ? 1 : -1))
      return
    }
    if (currentExercise.type === "choice" && CHOICE_KEY_PATTERN.test(key)) {
      const position = Number(key) - 1
      const choiceIndex = choiceOrder[position]
      if (choiceIndex === undefined) return
      event.preventDefault()
      selectChoice(choiceIndex)
      /**
       * 選んだ選択肢へフォーカスを移し、続けて Enter で次へ進めるようにする（ほかの選択肢の上の Enter はそれを選び直すため）
       */
      cardRef.current?.querySelectorAll<HTMLButtonElement>("li > button[aria-pressed]")[position]?.focus()
      return
    }
    if (event.key === "Backspace" && currentExercise.type === "reorder" && draft.placed.length > 0 && !isAnswerLocked) {
      event.preventDefault()
      reorderRef.current?.removeLast()
      return
    }
    if (event.key !== "Enter") return
    /**
     * 選んだ選択肢の上の Enter は、選び直しではなく次へにする（選ぶ → もう一度 Enter で次の問題）
     */
    const isSelectedChoice = target !== null && cardRef.current?.contains(target) === true && target.getAttribute("aria-pressed") === "true"
    if (target?.closest(SELF_ACTIVATING_SELECTOR) && !isSelectedChoice) return
    event.preventDefault()
    advanceOrSubmit()
  })

  /**
   * 問題を解くだけの画面なので、ショートカットは画面全体（window）で受ける
   */
  useEffect(() => {
    /**
     * window で受けた keydown を applyKeyboardShortcut に渡す
     */
    const forwardKeydown = (event: KeyboardEvent) => applyKeyboardShortcut(event)
    window.addEventListener("keydown", forwardKeydown)
    return () => window.removeEventListener("keydown", forwardKeydown)
  }, [])

  return (
    <>
      <GrammarTestTopBar
        answering={{
          answeredCount: countAnsweredTestExercises(exerciseKeys, answers),
          canSubmit,
          currentNumber: currentIndex + 1,
          isSubmitting: isSending,
          onSubmit: () => void submitAnswers(),
        }}
        chapterHref={chapterHref}
        exerciseCount={exercises.length}
        isResult={false}
        title={title}
      />
      <main className="mx-auto max-w-[720px] px-4 py-6 sm:px-6 sm:py-8">
        <nav aria-label="問題の番号">
          <ol className="-mx-1 flex gap-2 overflow-x-auto p-1">
            {exercises.map((exercise, index) => {
              const isAnswered = findTestAnswer(answers, exercise.key) !== undefined
              const isCurrent = index === currentIndex
              return (
                <li key={exercise.key}>
                  <button
                    ref={element => {
                      tabRefs.current[index] = element
                    }}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={isAnswered ? `問 ${index + 1}（回答済み）` : `問 ${index + 1}`}
                    className={`${NUMBER_TAB_CLASS} ${isCurrent ? "border-line-strong bg-raised text-fg" : "border-line text-fg-muted hover:bg-raised hover:text-fg"}`}
                    disabled={isSending}
                    onClick={() => moveToExercise(index)}
                    type="button"
                  >
                    {index + 1}
                    {isAnswered && <span aria-hidden className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-select" />}
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <div key={currentExercise.key} ref={cardRef} className="mt-4 rounded-card border border-line bg-surface px-4 pt-1 pb-6 shadow-card sm:px-6">
          <ExercisePrompt
            exercise={currentExercise}
            headingRef={headingRef}
            isAnswered={false}
            isHintOpen={isHintOpen}
            isRetry={false}
            onHintToggle={() => setIsHintOpen(isOpen => !isOpen)}
          />
          {currentExercise.type === "choice" && (
            <ChoiceExercise exercise={currentExercise} feedback={null} order={choiceOrder} selectedIndex={draft.choiceIndex} onSelect={selectChoice} />
          )}
          {currentExercise.type === "reorder" && (
            <ReorderExercise
              ref={reorderRef}
              exercise={currentExercise}
              feedback={null}
              placed={draft.placed}
              onPlacedChange={isAnswerLocked ? undefined : changePlacedTokens}
            />
          )}
          {currentExercise.type === "fill_blank" && (
            <>
              <FillBlankExercise
                describedById={fillBlankReason === null ? undefined : fillBlankReasonId}
                exercise={currentExercise}
                feedback={null}
                text={draft.text}
                onSubmitRequest={advanceOrSubmit}
                onTextChange={isAnswerLocked ? undefined : text => changeDraft({ ...draft, text })}
              />
              {/**
                * この画面は AppShell の外で本文に scroll-margin が付かないので、理由に区画の高さの分を付けて区画の上へ出す
                */}
              {fillBlankReason !== null && <p ref={fillBlankReasonRef} className="text-[13px] text-fg-muted max-sm:scroll-mb-[calc(var(--bottom-action-bar-h,0px)+8px)]" id={fillBlankReasonId}>{fillBlankReason}</p>}
            </>
          )}
        </div>

        {/**
          * 640px 未満は 4 択の長い選択肢で下のボタンが画面の外に出るので、画面の下端に張り付かせる
          */}
        <BottomActionBar className="mx-[calc(50%-50vw)] mt-6 px-[calc(50vw-50%)] sm:mx-0 sm:px-0" placement="page-bottom">
          <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-between">
            <Button disabled={currentIndex === 0 || isSending} size="md" variant="secondary" onClick={() => moveToExercise(currentIndex - 1)}>
              前の問題
              <span className="hidden lg:inline-flex"><Keycap isInButton>K</Keycap></span>
            </Button>
            {isLastExercise ? (
              <Button
                aria-describedby={submitBlocker === null ? undefined : submitBlockerId}
                disabled={!canSubmit}
                isBusy={isSending}
                size="lg"
                variant="primary"
                onClick={() => void submitAnswers()}
              >
                {isSending ? "採点しています" : "採点する"}
                <span className="hidden lg:inline-flex"><Keycap isInButton>Enter</Keycap></span>
              </Button>
            ) : (
              <Button disabled={isSending} size="md" variant="secondary" onClick={() => moveToExercise(currentIndex + 1)}>
                次の問題
                <span className="hidden lg:inline-flex"><Keycap isInButton>J</Keycap></span>
              </Button>
            )}
          </div>
          {isLastExercise && submitBlocker !== null && (
            <p className="mt-3 flex flex-wrap items-center justify-end gap-x-3 text-[13px] text-fg-muted" id={submitBlockerId}>
              {submitBlocker}
              {firstUnansweredIndex !== null && firstUnansweredIndex !== currentIndex && (
                <button
                  className={`font-semibold text-fg underline decoration-line-strong underline-offset-4 hover:decoration-primary ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
                  onClick={() => moveToExercise(firstUnansweredIndex)}
                  type="button"
                >
                  問 {firstUnansweredIndex + 1} へ
                </button>
              )}
            </p>
          )}
        </BottomActionBar>
        {submitStatus === "failed" && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-control border border-wrong px-4 py-3" role="alert">
            <p className="text-sm text-fg">採点できませんでした。通信を確かめてもう一度送ってください（答えは送ったときのままです）</p>
            <Button ref={retryRef} size="sm" variant="secondary" onClick={() => void submitAnswers()}>もう一度送る</Button>
          </div>
        )}
        {submitStatus === "invalid" && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-control border border-wrong px-4 py-3" role="alert">
            <p className="text-sm text-fg">問題が更新されました。ページを読み込み直してください</p>
            <Button ref={retryRef} size="sm" variant="secondary" onClick={() => window.location.reload()}>読み込み直す</Button>
          </div>
        )}
      </main>
    </>
  )
}

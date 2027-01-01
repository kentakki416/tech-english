"use client"

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"

import type { GetGrammarSectionProgressResponse, GrammarPublicExercise } from "@repo/api-schema"

import { Button, ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { buildChoiceOrders } from "@/features/grammar/choice-order"
import { describeCompletionBlocker, listAnsweredRecords, sortExerciseRecords } from "@/features/grammar/exercise-flow"
import { GRAMMAR_EXERCISES_ID } from "@/features/grammar/grammar-toc"
import { type NextUp, resolveXpTotalAfterCompletion } from "@/features/grammar/section-complete"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { useSoundEffects } from "@/libs/sound-effects"

import { AnsweredExerciseList } from "./AnsweredExerciseList"
import { ExerciseView } from "./ExerciseView"
import { useReportGrammarSolving } from "./GrammarSolvingScope"
import { useExerciseSession } from "./use-exercise-session"

/**
 * 完了の区画（SectionCompletePanel）のモジュールを読み込む
 */
const loadSectionCompletePanel = async () => import("./SectionCompletePanel")
/**
 * 完了の区画（ルミの絵と動き）は完了した後にしか出さないので、ページを開いたときの JavaScript に含めない
 */
const SectionCompletePanel = lazy(async () => ({ default: (await loadSectionCompletePanel()).SectionCompletePanel }))

const HEADING_ID = "exercises-heading"
const COMPLETE_BLOCKER_ID = "grammar-complete-blocker"
const COMPLETE_FAILED_ID = "grammar-complete-failed"

/**
 * 節の確認問題の区画。問題を 1 問ずつ出し、全問に 1 回答えたら 1 回目に間違えた問題だけをもう一度出し、条件がそろったら「この節を完了する」で完了を記録して完了の区画に替える（答えた問題の一覧は完了の区画の下に残す）。
 * 完了済みの節は「もう一度解く」で解き直せる。答えている間はルミと XP の数を出さない（完了の区画だけに出す）。
 * 解いている最中か（節を完了するまでと、もう一度解いている間）を、囲んでいる GrammarSolvingScope に知らせる。URL の # の先がこの区画なら、開いたときにこの区画までスクロールする
 */
export function GrammarExerciseArea({
  completedDateLabel,
  exercises,
  isNextGradedTest,
  learnerId,
  next,
  nextUp,
  progress,
  sectionLabel,
  sectionMinutes,
  xpTotal,
}: {
  /**
   * 完了済みの節の完了した日（「12月3日」）。完了していなければ null
   */
  completedDateLabel: string | null
  exercises: GrammarPublicExercise[]
  isNextGradedTest: boolean
  /**
   * 4 択の表示の順を決める種
   */
  learnerId: number
  next: ResultLink
  nextUp: NextUp
  progress: GetGrammarSectionProgressResponse
  sectionLabel: string
  sectionMinutes: number
  xpTotal: number | null
}) {
  const exerciseKeys = useMemo(() => exercises.map(exercise => exercise.key), [exercises])
  const choiceOrders = useMemo(() => buildChoiceOrders(exercises, learnerId), [exercises, learnerId])
  const session = useExerciseSession({
    completedAt: progress.completed_at,
    exerciseKeys,
    initialCompletion: progress.completion,
    initialRecords: sortExerciseRecords(exerciseKeys, progress.exercises),
    sectionKey: progress.section_key,
  })
  const sound = useSoundEffects()
  const [xpTotalAtOpen] = useState(xpTotal)
  const { flow } = session
  const completeButtonRef = useRef<HTMLButtonElement>(null)
  const exerciseHeaderRef = useRef<HTMLDivElement>(null)
  const nextLinkRef = useRef<HTMLAnchorElement>(null)
  const reloadButtonRef = useRef<HTMLButtonElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  useReportGrammarSolving(session.completedResult === null && (flow.kind === "answering" || flow.kind === "feedback" || flow.kind === "ready"))

  // 最後の問題の「次へ」を押すとカードの中身が消えてフォーカスを失うので、次に押すボタン（完了する・次の節へ）へ移す
  useEffect(() => {
    if (session.hasAdvanced && (flow.kind === "ready" || flow.kind === "review_done")) (completeButtonRef.current ?? nextLinkRef.current)?.focus()
  }, [flow.kind, session.hasAdvanced])

  // ログインの後に `#exercises` 付きの URL へ戻ったとき、ブラウザは後から流れてくるこの区画まではスクロールしないので、描いた後に送る
  useEffect(() => {
    if (window.location.hash === `#${GRAMMAR_EXERCISES_ID}`) sectionRef.current?.scrollIntoView()
  }, [])

  // 送信中は完了のボタンが押せなくなり、押した人のフォーカスが body に落ちるので、記録できなかった文を出すときに次に押すボタン
  // （記録できなかったときは「この節を完了する」、答えた記録が変わったときは「読み込み直す」）へ移す。送信中にほかへ移ったフォーカスは奪わない
  useEffect(() => {
    if (document.activeElement !== document.body) return
    if (session.completeStatus === "failed") completeButtonRef.current?.focus()
    if (session.completeStatus === "not_ready") reloadButtonRef.current?.focus()
  }, [session.completeStatus])

  const canComplete = progress.completed_at === null && session.completion.can_complete

  // 完了できるようになった時点で完了の区画を読み始め、押したときには読み終えているようにする
  useEffect(() => {
    if (canComplete) void loadSectionCompletePanel()
  }, [canComplete])

  const listedRecords = listAnsweredRecords({ exerciseKeys, flow, records: session.records })

  if (session.completedResult) {
    return (
      <>
        <Suspense>
          <SectionCompletePanel
            exerciseKeys={exerciseKeys}
            isNextGradedTest={isNextGradedTest}
            next={next}
            nextUp={nextUp}
            records={session.records}
            result={session.completedResult}
            sectionLabel={sectionLabel}
            sectionMinutes={sectionMinutes}
            xpTotalAfterCompletion={resolveXpTotalAfterCompletion({ earned: session.completedResult.rewards.xp.earned, latestTotal: xpTotal, totalAtOpen: xpTotalAtOpen })}
          />
        </Suspense>
        <AnsweredExerciseList choiceOrders={choiceOrders} exercises={exercises} records={listedRecords} />
      </>
    )
  }

  const shownExerciseKey = flow.kind === "answering" ? flow.exerciseKey : flow.kind === "feedback" ? flow.feedback.exerciseKey : null
  const shownExercise = exercises.find(exercise => exercise.key === shownExerciseKey)
  const shownPhase = flow.kind === "answering" ? flow.phase : flow.kind === "feedback" ? flow.feedback.phase : null
  const completionBlocker = describeCompletionBlocker(session.completion)
  // フォーカスを戻したときの読み上げが alert を遮っても、失敗したことがボタンの説明として伝わるようにする
  const completeButtonDescriptionIds = [completionBlocker ? COMPLETE_BLOCKER_ID : null, session.completeStatus === "failed" ? COMPLETE_FAILED_ID : null].filter(id => id !== null)
  const isNextPrimary = flow.kind === "completed" || flow.kind === "review_done"
  const isLastFeedback = flow.kind === "feedback" && canComplete

  /**
   * 最後の答えの帯を閉じて、節の完了を記録する
   */
  const closeLastFeedbackAndComplete = () => {
    session.goNext()
    void session.complete()
  }

  return (
    <section ref={sectionRef} aria-labelledby={HEADING_ID} className="mt-8 scroll-mt-24" id={GRAMMAR_EXERCISES_ID}>
      <Panel as="div">
        {/* 1024px 以上は上に張り付くバーが無いので、次の問題でこの行を上へ送ったときに、カードの上端の線まで画面に残す */}
        <div ref={exerciseHeaderRef} className="flex items-center justify-between gap-3 lg:scroll-mt-6">
          <h2 className="text-lg font-bold text-fg" id={HEADING_ID}>確認問題</h2>
          <div className="flex items-center gap-1">
            {(flow.kind === "answering" || flow.kind === "feedback") && (
              <span className="font-display text-sm font-extrabold text-fg-muted tabular-nums">{flow.position.label}</span>
            )}
            <SoundEffectToggle isEnabled={sound.isEnabled} showsLabel={false} onToggle={sound.toggleSoundEnabled} />
          </div>
        </div>
        {session.records.length === 0 && flow.kind === "answering" && (
          <p className="mt-1 text-[13px] text-select">全問に答えて完了すると XP がもらえます</p>
        )}
        {(flow.kind === "answering" || flow.kind === "feedback") && (
          <ProgressBar className="mt-3" label="確認問題の進み" size="sm" value={flow.position.done / Math.max(flow.position.total, 1)} />
        )}
        {shownExercise && shownPhase && (
          <ExerciseView
            key={`${shownExercise.key}-${shownPhase}`}
            // 次の問題へ進んだら、何問目か（n / N）と進みの棒が見えるよう、確認問題の見出しの行を上へ送る
            advanceScrollTargetRef={exerciseHeaderRef}
            choiceOrder={choiceOrders.get(shownExercise.key) ?? []}
            exercise={shownExercise}
            feedback={flow.kind === "feedback" ? flow.feedback : null}
            isRetry={shownPhase === "retry"}
            // 最後の問題に答えた後は、「次へ」の区画のボタンで完了する。375px では下にある完了のボタンが答えた直後の画面に入らないため
            nextLabel={isLastFeedback ? "この節を完了する" : flow.kind === "feedback" ? flow.nextLabel : ""}
            sendStatus={session.sendStatus}
            shouldFocusPrompt={session.hasAdvanced}
            onNext={isLastFeedback ? closeLastFeedbackAndComplete : session.goNext}
            onResend={session.resendAnswer}
            onSubmit={session.submitAnswer}
          />
        )}
        {flow.kind === "ready" && <p className="mt-4 text-sm text-fg">確認問題をすべて解き終えました。この節を完了しましょう</p>}
        {flow.kind === "completed" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <p className="text-sm text-fg">{completedDateLabel === null ? "この節は完了しています" : `この節は ${completedDateLabel}に完了しています`}</p>
            <Button size="sm" variant="secondary" onClick={session.startReview}>もう一度解く</Button>
          </div>
        )}
        {flow.kind === "review_done" && <p className="mt-4 text-sm text-fg">解き終えました</p>}
      </Panel>

      <AnsweredExerciseList choiceOrders={choiceOrders} exercises={exercises} records={listedRecords} />

      <div className="mt-6">
        {progress.completed_at !== null ? (
          <ButtonLink ref={nextLinkRef} className="w-full sm:w-auto" href={next.href} size="lg" variant={isNextPrimary ? "primary" : "secondary"}>{next.label}</ButtonLink>
        ) : (
          <>
            {/* 問題のカードの「答える」「次へ」と主要ボタンが 2 つ並んで見えないよう、問題を出している間は出さず、完了できる条件の文だけを出す */}
            {!shownExercise && (
              <Button
                ref={completeButtonRef}
                aria-describedby={completeButtonDescriptionIds.length > 0 ? completeButtonDescriptionIds.join(" ") : undefined}
                className="w-full sm:w-auto"
                disabled={!canComplete}
                isBusy={session.completeStatus === "sending"}
                size="lg"
                variant="primary"
                onClick={() => void session.complete()}
              >
                {session.completeStatus === "sending" ? "記録しています" : "この節を完了する"}
              </Button>
            )}
            {completionBlocker && <p className="mt-2 text-[13px] text-fg-muted" id={COMPLETE_BLOCKER_ID}>{completionBlocker}</p>}
            {session.completeStatus === "failed" && (
              <p className="mt-2 text-[13px] text-wrong" id={COMPLETE_FAILED_ID} role="alert">完了を記録できませんでした。もう一度押してください</p>
            )}
            {session.completeStatus === "not_ready" && (
              <div className="mt-2 flex flex-wrap items-center gap-3" role="alert">
                <p className="text-[13px] text-wrong">答えた記録が変わりました。ページを読み込み直してください</p>
                <Button ref={reloadButtonRef} size="sm" variant="secondary" onClick={() => window.location.reload()}>読み込み直す</Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

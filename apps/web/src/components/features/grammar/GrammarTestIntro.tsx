"use client"

import { type ReactNode, useEffect, useId, useRef, useState } from "react"

import type { GetGrammarTestProgressResponse, GetGrammarTestResponse } from "@repo/api-schema"

import { Button } from "@/components/ui/Button"
import { formatGrammarMinutes } from "@/features/grammar/grammar-toc"
import { countAnsweredTestExercises, describeLastTestSubmission, describeTestAnsweredCount, formatTestScore } from "@/features/grammar/test-flow"
import type { SavedGrammarTestProgress } from "@/features/grammar/test-progress-storage"
import { formatMonthDayInTimeZone } from "@/libs/format"

import { GrammarTestResultList } from "./GrammarTestResultList"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 章末テストを始める前のカードの枠。章の名前・問題の数・所要時間・合格の決まり・途中の答えを端末に保存することを出し、自分の結果とボタンは children で受ける
 */
export function GrammarTestIntroFrame({ chapterLabel, children, exerciseCount, minutes }: { chapterLabel: string, children: ReactNode, exerciseCount: number, minutes: number }) {
  return (
    <section aria-labelledby="grammar-test-heading" className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
      <p className="text-sm font-bold text-fg-muted"><LeadingHyphenNowrapText text={chapterLabel} /></p>
      <h1 className="mt-1 font-display text-[28px] leading-tight font-extrabold text-fg" id="grammar-test-heading">章末テスト</h1>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg tabular-nums">
        <span>{exerciseCount} 問</span>
        <span>{formatGrammarMinutes(minutes)}</span>
      </p>
      <p className="mt-3 text-sm leading-relaxed text-fg-muted">全問に答えると採点できます。正答 70% 以上で合格の印が付きます</p>
      {children}
      <p className="mt-5 text-xs text-fg-faint">答えている途中の答えは、この端末に 24 時間保存されます</p>
    </section>
  )
}

type LastSubmission = NonNullable<GetGrammarTestProgressResponse["last_submission"]>

/**
 * 前回の採点の点と、採点した日（timeZone での月日）を「前回 3 / 5（…）」の文にする
 */
const describeLastSubmission = (lastSubmission: LastSubmission, timeZone: string): string =>
  describeLastTestSubmission({
    correctCount: lastSubmission.correct_count,
    exerciseCount: lastSubmission.exercise_count,
    submittedDateLabel: formatMonthDayInTimeZone(lastSubmission.submitted_at, timeZone),
  })

/**
 * 章末テストの自分の記録として、最高点と合格の印、前回の点と日付、前回の結果を開閉するボタンを出す。まだ採点していなければ「まだ受けていません」を出す
 */
function GrammarTestRecord({
  isLastShown,
  lastResultsId,
  progress,
  timeZone,
  onToggleLast,
}: {
  isLastShown: boolean
  lastResultsId: string
  progress: GetGrammarTestProgressResponse
  timeZone: string
  onToggleLast: () => void
}) {
  const lastSubmission = progress.last_submission
  if (progress.best_correct_count === null || lastSubmission === null) return <p className="text-sm text-fg-muted">まだ受けていません</p>

  return (
    <div className="space-y-2 text-sm text-fg tabular-nums">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>最高点 <strong className="font-display text-base font-extrabold">{formatTestScore({ correctCount: progress.best_correct_count, exerciseCount: progress.exercise_count })}</strong></span>
        {progress.is_passed
          ? <span className="rounded-full bg-primary px-2 text-xs font-bold text-on-primary">✓ 合格</span>
          : <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs font-bold text-fg-muted">合格の印はまだです</span>}
      </p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-fg-muted">{describeLastSubmission(lastSubmission, timeZone)}</span>
        <Button aria-controls={isLastShown ? lastResultsId : undefined} aria-expanded={isLastShown} size="sm" variant="ghost" onClick={onToggleLast}>
          前回の結果を見る
        </Button>
      </p>
    </div>
  )
}

/**
 * 章末テストを始める前の画面。自分の記録と、端末に途中の答えがあれば答えた数・「続きから」・「最初から」を、無ければ「始める」を出す。
 * 「前回の結果を見る」で前回の問題ごとの結果を開閉し、開いたら結果の一覧までスクロールする
 */
export function GrammarTestIntro({
  chapterLabel,
  choiceOrders,
  progress,
  saved,
  test,
  timeZone,
  onRestart,
  onResume,
  onStart,
}: {
  chapterLabel: string
  choiceOrders: ReadonlyMap<string, readonly number[]>
  progress: GetGrammarTestProgressResponse
  saved: SavedGrammarTestProgress | null
  test: GetGrammarTestResponse
  timeZone: string
  onRestart: () => void
  onResume: (saved: SavedGrammarTestProgress) => void
  onStart: () => void
}) {
  const [isLastShown, setIsLastShown] = useState(false)
  const lastResultsId = useId()
  const lastResultsRef = useRef<HTMLDivElement>(null)
  const lastSubmission = progress.last_submission
  const exerciseKeys = test.exercises.map(exercise => exercise.key)

  // 一覧はカードの下に出て画面の外になりやすいので、開いたら一覧の上端まで送る
  useEffect(() => {
    if (isLastShown) lastResultsRef.current?.scrollIntoView({ block: "start" })
  }, [isLastShown])

  return (
    <>
      <GrammarTestIntroFrame chapterLabel={chapterLabel} exerciseCount={exerciseKeys.length} minutes={test.minutes}>
        <div className="mt-5 border-t border-line pt-4">
          <GrammarTestRecord
            isLastShown={isLastShown}
            lastResultsId={lastResultsId}
            progress={progress}
            timeZone={timeZone}
            onToggleLast={() => setIsLastShown(isShown => !isShown)}
          />
        </div>
        {saved ? (
          <div className="mt-6">
            <p className="text-sm font-bold text-fg">
              {describeTestAnsweredCount({ answeredCount: countAnsweredTestExercises(exerciseKeys, saved.answers), exerciseCount: exerciseKeys.length })}
            </p>
            <div className="mt-3 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Button size="lg" variant="primary" onClick={() => onResume(saved)}>続きから</Button>
              <Button size="md" variant="secondary" onClick={onRestart}>最初から</Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-stretch sm:flex-row">
            <Button size="lg" variant="primary" onClick={onStart}>始める</Button>
          </div>
        )}
      </GrammarTestIntroFrame>
      {isLastShown && lastSubmission && (
        <div ref={lastResultsRef} className="mt-10 scroll-mt-4" id={lastResultsId}>
          <GrammarTestResultList choiceOrders={choiceOrders} exercises={test.exercises} heading={`${describeLastSubmission(lastSubmission, timeZone)}の結果`} results={lastSubmission.results} />
        </div>
      )}
    </>
  )
}

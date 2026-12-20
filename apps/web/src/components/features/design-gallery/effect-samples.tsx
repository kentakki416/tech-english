"use client"

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { FIREFLY_CAGE_OPEN_MS, FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { LoadingWait, type LoadingWaitVariant } from "@/components/ui/LoadingWait"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { Skeleton } from "@/components/ui/Skeleton"
import { resolveReadingReaction } from "@/features/learning-reward/completion-reaction"
import type { StreakRewardSummary } from "@/features/streak/streak-rewards"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

export type EffectSample = {
  id: string
  description: string
  reducedMotionAppearance: string
  render: () => ReactNode
  title: string
}

const SAMPLE_RESULTS = [true, true, false, true, true]

const COMPLETION_SCORE_OPTIONS = [
  { label: "全問正解", value: "all" },
  { label: "半分以上", value: "half" },
  { label: "半分未満", value: "low" },
] as const

type CompletionScoreOption = (typeof COMPLETION_SCORE_OPTIONS)[number]["value"]

const COMPLETION_RESULTS: Record<CompletionScoreOption, boolean[]> = {
  all: [true, true, true, true, true],
  half: [true, false, true, true, false],
  low: [false, true, false, false, false],
}

const SAMPLE_STREAK: StreakRewardSummary = { current: 4, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] }

/**
 * 読解の結果の完了の区画（CompletionHero）を、5 問の正誤（results）で出す。区画が出たときに見出しへ移す focus は、描く前に focus があった場所へ戻す
 */
function ReadingCompletionHero({ results }: { results: boolean[] }) {
  const focusedBeforeHeroRef = useRef<Element | null>(null)
  const correctCount = results.filter(Boolean).length
  /**
   * 1 問 5 XP と最初の提出の 10 XP。この回の前の累計は 1,210 XP（どれも読解の札の見本と同じ数）
   */
  const earnedXp = correctCount * 5 + 10

  /**
   * ページを開いたときに focus が下の見本の見出しへ飛ぶと、Tab が目次から始まらないため戻す。
   * 区画の effect より先に動く layout effect で今の focus を覚え、子（区画）の effect の後に動く親の effect で戻す
   */
  useLayoutEffect(() => {
    focusedBeforeHeroRef.current = document.activeElement
  }, [])
  useEffect(() => {
    const focusedBeforeHero = focusedBeforeHeroRef.current
    if (focusedBeforeHero instanceof HTMLElement && focusedBeforeHero.isConnected && focusedBeforeHero !== document.body) {
      focusedBeforeHero.focus({ preventScroll: true })
      return
    }
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  }, [])

  return (
    <CompletionHero
      hasChime={false}
      isAnimated
      reaction={resolveReadingReaction({ correctCount, questionCount: results.length })}
      streak={SAMPLE_STREAK}
      wrongAnswers={null}
    >
      <CompletionStats
        footnote={describeXpBreakdownSummary({
          breakdown: [
            { amount: correctCount * 5, count: correctCount, kind: "reading_correct_answers" },
            { amount: 10, count: 1, kind: "reading_first_submission" },
          ],
          total: 1210 + earnedXp,
        })}
      >
        <CompletionStatCard
          format="count"
          label="正解"
          note={<ScoreSquares animate results={results} size="sm" />}
          order={0}
          suffix={` / ${results.length}`}
          tone="correct"
          value={correctCount}
        />
        <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={earnedXp} />
        <CompletionStatCard format="duration" label="時間" note="制限 5:00" order={2} tone="muted" value={192} />
      </CompletionStats>
    </CompletionHero>
  )
}

/**
 * 正解の数（全問正解・半分以上・半分未満）を選ぶ切り替えと、選んだ数の読解の完了の区画を出す。選び直すと区画を作り直して最初から動かす
 */
function CompletionHeroSample() {
  const [scoreOption, setScoreOption] = useState<CompletionScoreOption>("all")

  return (
    <>
      <SegmentedControl label="正解の数" options={COMPLETION_SCORE_OPTIONS} value={scoreOption} onChange={setScoreOption} />
      <div className="mt-5">
        {/**
          * key は区画ではなく、focus を戻す部品に付ける。開発の StrictMode は新しく描いた部品の effect だけをもう一度動かし、
          * 区画だけを作り直すと、区画が見出しへ focus を移し直した後に戻せないため
          */}
        <ReadingCompletionHero key={scoreOption} results={COMPLETION_RESULTS[scoreOption]} />
      </div>
    </>
  )
}

/**
 * 骨組みの見本の箱（灰色の行 3 本とボタンの形）に、読み込み中の待ち（variant）を重ねて出す
 */
function LoadingWaitOverSkeleton({ variant }: { variant: LoadingWaitVariant }) {
  return (
    <div className="relative flex h-56 flex-col gap-3 rounded-xl border border-line bg-canvas p-4">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="mt-auto h-11 w-36" radius="control" />
      <LoadingWait placement="card" variant={variant} />
    </div>
  )
}

/**
 * FireflyCage は時計を持たないので、描いた次のフレームで開き始め、開き切ったら open にする。
 * 動きを減らす設定では、ボードと同じく closed から直接 open にする
 */
function OpeningFireflyCages() {
  const [state, setState] = useState<FireflyCageState>("closed")

  useEffect(() => {
    let timer = 0
    const frame = requestAnimationFrame(() => {
      if (readPrefersReducedMotion()) {
        setState("open")
        return
      }
      setState("opening")
      timer = window.setTimeout(() => setState("open"), FIREFLY_CAGE_OPEN_MS)
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div className="flex items-end gap-10">
      <FireflyCage className="h-[52px]" state={state} />
      <FireflyCage className="h-[156px]" state={state} />
    </div>
  )
}

export const EFFECT_SAMPLES: readonly EffectSample[] = [
  {
    id: "completion-hero",
    description: "読解の結果の一番上。ルミ・見出し・一言・札・連続日数が 1.5 秒以内に順に出て、正解の数でルミと見出しが替わる。押すと最後の状態に飛ぶ。この見本では効果音を鳴らさない",
    reducedMotionAppearance: "順に出さずに最後の状態で出す。ルミは静止画で、数えずに最後の数を出す",
    render: () => <CompletionHeroSample />,
    title: "完了の区画（読解の結果）",
  },
  {
    id: "completion-stats-attempt",
    description: "読解の結果。数が 0 から増え、正解の札の下で問題ごとのランプが順に点く",
    reducedMotionAppearance: "数えずに最後の数を出し、ランプは最初から点いている",
    render: () => (
      <CompletionStats
        footnote={describeXpBreakdownSummary({
          breakdown: [
            { amount: 20, count: 4, kind: "reading_correct_answers" },
            { amount: 10, count: 1, kind: "reading_first_submission" },
          ],
          total: 1240,
        })}
      >
        <CompletionStatCard
          format="count"
          label="正解"
          note={<ScoreSquares animate results={SAMPLE_RESULTS} size="sm" />}
          order={0}
          suffix=" / 5"
          tone="correct"
          value={4}
        />
        <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={30} />
        <CompletionStatCard format="duration" label="時間" note="制限 5:00" order={2} tone="muted" value={192} />
      </CompletionStats>
    ),
    title: "完了の区画の札（読解）",
  },
  {
    id: "completion-stats-vocabulary",
    description: "単語のふりかえり。数が 0 から増える",
    reducedMotionAppearance: "数えずに最後の数を出す",
    render: () => (
      <CompletionStats
        footnote={describeXpBreakdownSummary({ breakdown: [{ amount: 16, count: 10, kind: "vocabulary_review" }], total: 1256 })}
      >
        <CompletionStatCard format="count" label="覚えた" order={0} tone="primary" value={8} />
        <CompletionStatCard format="count" label="まだ" order={1} tone="muted" value={2} />
        <CompletionStatCard format="xp" label="得た XP" order={2} tone="xp" value={16} />
      </CompletionStats>
    ),
    title: "完了の区画の札（単語）",
  },
  {
    id: "score-squares",
    description: "問題ごとの正誤のランプ（大）。左から順に点く",
    reducedMotionAppearance: "最初から点いている",
    render: () => <ScoreSquares animate results={[...SAMPLE_RESULTS, null]} size="lg" />,
    title: "正誤のランプ",
  },
  {
    id: "firefly-cage",
    description: "ユニットを終えたときの報酬の蛍籠（ボードの 52px と、拡大の 156px）。1.2 秒で開く",
    reducedMotionAppearance: "開く動きなしで、屋根と胴が消えて開いた形になる",
    render: () => <OpeningFireflyCages />,
    title: "蛍籠",
  },
  {
    id: "loading-wait",
    description: "読み込みが 1 秒を超えたときだけ骨組みの上に出し、5 秒で文を「時間がかかっています」に替え、10 秒で「もう一度読み込む」を足す。上がルミ、下が明かりの点（キャラクターを出さない画面）。見本の中は押せず、読み上げない",
    reducedMotionAppearance: "ルミの浮き沈みと点の明滅を止め、点は灯ったままにする。出る・文が替わる時刻は同じ",
    render: () => (
      /**
        * 何も読み込んでいないページで「時間がかかっています」を読み上げず、「もう一度読み込む」でこのページを開き直さない
        */
      <div inert className="grid gap-3">
        <LoadingWaitOverSkeleton variant="lumi" />
        <LoadingWaitOverSkeleton variant="lights" />
      </div>
    ),
    title: "読み込み中の待ち",
  },
]

"use client"

import { type ReactNode, useEffect, useState } from "react"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { FIREFLY_CAGE_OPEN_MS, FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { LoadingWait, type LoadingWaitVariant } from "@/components/ui/LoadingWait"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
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

const SAMPLE_STREAK: StreakRewardSummary = { current: 4, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [], weeklyMission: null }

/**
 * 読解の結果の得たもの 3 つの札（正解の数と問題ごとのランプ・得た XP・時間）と内訳の行を、5 問の正誤（results）で出す
 */
function ReadingCompletionStats({ results }: { results: boolean[] }) {
  const correctCount = results.filter(Boolean).length
  // 1 問 5 XP と最初の提出の 10 XP。この回の前の累計は 1,210 XP とする
  const earnedXp = correctCount * 5 + 10

  return (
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
  )
}

/**
 * 読解の結果の完了の区画（CompletionHero）を、5 問の正誤（results）で、中へ focus が移らず読み上げない見本として出す
 */
function ReadingCompletionHero({ results }: { results: boolean[] }) {
  return (
    // 区画は出たときに見出しへ focus を移すので、そのままだとページを開いた直後の Tab の起点が下の見本へ飛ぶ。inert の中では focus が移らない
    <div inert>
      <CompletionHero
        hasChime={false}
        isAnimated
        reaction={resolveReadingReaction({ correctCount: results.filter(Boolean).length, questionCount: results.length })}
        streak={SAMPLE_STREAK}
        wrongAnswers={null}
      >
        <ReadingCompletionStats results={results} />
      </CompletionHero>
    </div>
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
 * 蛍籠を 52px と 156px の 2 つの大きさで描き、描いた次のフレームで開き始め、FIREFLY_CAGE_OPEN_MS の後に開き切った形（open）にする。
 * 動きを減らす設定では、closed から直接 open にする
 */
function OpeningFireflyCages() {
  const [state, setState] = useState<FireflyCageState>("closed")

  // FireflyCage は時計を持たないので、opening から open に移す時刻をここで数える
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
    id: "completion-hero-all",
    description: "読解の結果の一番上（5 問中 5 問正解）。ルミ・見出し・一言・札・連続日数が 1.5 秒以内に順に出て、押すと最後の状態に飛ぶ。見本では効果音を鳴らさず、中へ focus が移らず読み上げない",
    reducedMotionAppearance: "順に出さずに最後の状態で出す。ルミは静止画で、数えずに最後の数を出す",
    render: () => <ReadingCompletionHero results={[true, true, true, true, true]} />,
    title: "完了の区画（全問正解）",
  },
  {
    id: "completion-hero-half",
    description: "5 問中 3 問正解。ルミが cheer になり、間違えた問題の根拠を確かめるよう促す",
    reducedMotionAppearance: "順に出さずに最後の状態で出す。ルミは静止画で、数えずに最後の数を出す",
    render: () => <ReadingCompletionHero results={[true, false, true, true, false]} />,
    title: "完了の区画（半分以上）",
  },
  {
    id: "completion-hero-low",
    description: "5 問中 1 問正解。ルミが oops から encourage に替わって励ます",
    reducedMotionAppearance: "順に出さずに最後の状態で出す。oops は出さず、encourage の静止画で、数えずに最後の数を出す",
    render: () => <ReadingCompletionHero results={[false, true, false, false, false]} />,
    title: "完了の区画（半分未満）",
  },
  {
    id: "completion-stats-attempt",
    description: "読解の結果。数が 0 から増え、正解の札の下で問題ごとのランプが順に点く",
    reducedMotionAppearance: "数えずに最後の数を出し、ランプは最初から点いている",
    render: () => <ReadingCompletionStats results={SAMPLE_RESULTS} />,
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
      // 何も読み込んでいないページで「時間がかかっています」を読み上げず、「もう一度読み込む」でこのページを開き直さない
      <div inert className="grid gap-3">
        <LoadingWaitOverSkeleton variant="lumi" />
        <LoadingWaitOverSkeleton variant="lights" />
      </div>
    ),
    title: "読み込み中の待ち",
  },
]

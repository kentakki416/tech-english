"use client"

import { type ReactNode, useEffect, useState } from "react"

import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { FIREFLY_CAGE_OPEN_MS, FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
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
]

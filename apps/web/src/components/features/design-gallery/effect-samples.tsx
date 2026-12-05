import type { ReactNode } from "react"

import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

export type EffectSample = {
  id: string
  description: string
  reducedMotion: string
  render: () => ReactNode
  title: string
}

const SAMPLE_RESULTS = [true, true, false, true, true]

export const EFFECT_SAMPLES: readonly EffectSample[] = [
  {
    id: "completion-stats-attempt",
    description: "読解の結果。数が 0 から増え、正解の札の下で問題ごとのランプが順に点く",
    reducedMotion: "数えずに最後の数を出し、ランプは最初から点いている",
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
          suffix=" / 5"
          tone="correct"
          value={4}
        />
        <CompletionStatCard format="xp" label="得た XP" tone="xp" value={30} />
        <CompletionStatCard format="duration" label="時間" note="制限 5:00" tone="muted" value={192} />
      </CompletionStats>
    ),
    title: "完了の区画の札（読解）",
  },
  {
    id: "completion-stats-vocabulary",
    description: "単語のふりかえり。数が 0 から増える",
    reducedMotion: "数えずに最後の数を出す",
    render: () => (
      <CompletionStats
        footnote={describeXpBreakdownSummary({ breakdown: [{ amount: 16, count: 10, kind: "vocabulary_review" }], total: 1256 })}
      >
        <CompletionStatCard format="count" label="覚えた" tone="primary" value={8} />
        <CompletionStatCard format="count" label="まだ" tone="muted" value={2} />
        <CompletionStatCard format="xp" label="得た XP" tone="xp" value={16} />
      </CompletionStats>
    ),
    title: "完了の区画の札（単語）",
  },
  {
    id: "score-squares",
    description: "問題ごとの正誤のランプ（大）。左から順に点く",
    reducedMotion: "最初から点いている",
    render: () => <ScoreSquares animate results={[...SAMPLE_RESULTS, null]} size="lg" />,
    title: "正誤のランプ",
  },
]

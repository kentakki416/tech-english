"use client"

import { useEffect, useRef } from "react"

import { CompletionHero } from "@/components/features/learning-reward/CompletionHero"
import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { PathProgressNote } from "@/components/features/learning-reward/PathProgressNote"
import { ButtonLink } from "@/components/ui/Button"
import { countFirstCorrect, type ExerciseRecord } from "@/features/grammar/exercise-flow"
import { formatGrammarMinutes } from "@/features/grammar/grammar-toc"
import {
  type NextUp,
  resolveGrammarSectionReaction,
  resolveSectionCompleteActions,
} from "@/features/grammar/section-complete"
import type { ResultLink } from "@/features/learning-reward/path-progress"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import type { CompletedResult } from "./use-exercise-session"

/**
 * 節を完了した直後の区画。確認問題のカードの場所（ページの下の方）に出るので、出したら区画の上端までスクロールする。
 * もう一度完了した（XP なし）ときは、札を「1 回目の正解」と「時間」の 2 つにする
 */
export function SectionCompletePanel({
  exerciseKeys,
  next,
  nextUp,
  records,
  result,
  sectionLabel,
  sectionMinutes,
  xpTotalAfterCompletion,
}: {
  exerciseKeys: readonly string[]
  next: ResultLink
  nextUp: NextUp
  records: readonly ExerciseRecord[]
  result: CompletedResult
  sectionLabel: string
  sectionMinutes: number
  /**
   * この完了の後の XP の累計（取れなかったら null で、累計を出さない）
   */
  xpTotalAfterCompletion: number | null
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const { isFirstCompletion, rewards } = result
  const firstCorrectCount = countFirstCorrect(exerciseKeys, records)
  const reaction = resolveGrammarSectionReaction({ exerciseCount: exerciseKeys.length, firstCorrectCount, isFirstCompletion, sectionLabel })
  const actions = resolveSectionCompleteActions({ hasCompletedTile: rewards.path.completed_tiles.length > 0, next })

  useEffect(() => {
    panelRef.current?.scrollIntoView({ block: "start" })
  }, [])

  return (
    <div ref={panelRef} className="mt-8 rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
      <CompletionHero
        extra={(
          <div className="mt-5 space-y-4">
            <PathProgressNote completedTiles={rewards.path.completed_tiles} />
            <p className="text-[13px] text-fg-muted">
              次は <strong className="font-bold text-fg">{nextUp.label}</strong>（{formatGrammarMinutes(nextUp.minutes)}）
            </p>
          </div>
        )}
        hasChime={reaction.motion === "celebrate"}
        isAnimated
        reaction={reaction}
        streakDays={rewards.streak.is_first_of_day ? rewards.streak.current : null}
        wrongAnswers={null}
      >
        <CompletionStats
          footnote={isFirstCompletion
            ? describeXpBreakdownSummary({ breakdown: rewards.xp.breakdown, total: xpTotalAfterCompletion })
            : null}
        >
          <CompletionStatCard format="count" label="1 回目の正解" order={0} suffix={` / ${exerciseKeys.length}`} tone="correct" value={firstCorrectCount} />
          {isFirstCompletion && <CompletionStatCard format="xp" label="得た XP" order={1} tone="xp" value={rewards.xp.earned} />}
          <CompletionStatCard
            format="duration"
            label="時間"
            note={`目安 ${sectionMinutes} 分`}
            order={isFirstCompletion ? 2 : 1}
            tone="muted"
            value={result.activeSeconds}
          />
        </CompletionStats>
      </CompletionHero>
      <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center">
        <ButtonLink href={actions.primary.href} size="lg" variant="primary">{actions.primary.label}</ButtonLink>
        {actions.secondary.map(link => (
          <ButtonLink key={link.href} href={link.href} size="md" variant="secondary">{link.label}</ButtonLink>
        ))}
      </div>
    </div>
  )
}

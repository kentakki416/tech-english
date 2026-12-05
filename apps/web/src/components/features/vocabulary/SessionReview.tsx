"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import type { LearningActivityRewards, ReviewVocabularyCardRequest } from "@repo/api-schema"

import { CompletionStatCard, CompletionStats } from "@/components/features/learning-reward/CompletionStats"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { Button, ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"
import { describeXpBreakdownSummary } from "@/features/xp/xp-labels"

import type { VocabularyCard } from "./PaperCard"

/**
 * 1 枚の答え。clientReviewId は送り直しでも同じ値を使う（API が冪等）
 */
export type CardAnswer = {
  activeSeconds: number
  clientReviewId: string
  grade: ReviewVocabularyCardRequest["grade"]
  lemma: string
  rewards: LearningActivityRewards | null
  saveStatus: "failed" | "saved" | "saving"
}

export function ProgressSquares({ answers, total }: { answers: Pick<CardAnswer, "grade">[], total: number }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: total }, (_, index) => {
        const grade = answers[index]?.grade
        return (
          <span
            key={index}
            className={`size-2.5 rounded-[2px] ${
              grade === "remembered"
                ? "bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on"
                : grade === "forgot"
                  ? "border border-wrong/70 bg-wrong-wash"
                  : index === answers.length
                    ? "bg-heat-0 ring-1 ring-fg/60"
                    : "bg-heat-0"
            }`}
          />
        )
      })}
    </span>
  )
}

export function SessionReview({
  answers,
  cards,
  initialXpTotal,
  onRetrySave,
}: {
  answers: CardAnswer[]
  cards: VocabularyCard[]
  initialXpTotal: number | null
  onRetrySave: () => void
}) {
  const router = useRouter()
  const [isRefreshing, startRefresh] = useTransition()
  const rememberedCount = answers.filter(item => item.grade === "remembered").length
  const forgotCards = cards.filter((_, index) => answers[index]?.grade === "forgot")
  const failedCount = answers.filter(item => item.saveStatus === "failed").length
  const isSaving = answers.some(item => item.saveStatus === "saving")
  const xp = summarizeSessionXp(answers)

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <h1 className="text-center text-sm text-fg-muted">ふりかえり</h1>
      <div className="mt-4">
        <CompletionStats
          footnote={isSaving ? null : describeXpBreakdownSummary({
            breakdown: xp.breakdown,
            total: initialXpTotal === null ? null : initialXpTotal + xp.earned,
          })}
        >
          <CompletionStatCard format="count" label="覚えた" tone="primary" value={rememberedCount} />
          <CompletionStatCard format="count" label="まだ" tone="muted" value={answers.length - rememberedCount} />
          <CompletionStatCard format="xp" isPending={isSaving} label="得た XP" tone="xp" value={xp.earned} />
        </CompletionStats>
      </div>
      <div className="mt-3 flex justify-center"><ProgressSquares answers={answers} total={answers.length} /></div>

      {failedCount > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-wrong/50 bg-wrong-wash px-4 py-3" role="alert">
          <p className="text-sm text-fg">保存できなかったカードが {failedCount} 枚あります。</p>
          <button className={`rounded-md border border-wrong/60 px-3 py-1.5 text-sm text-fg hover:bg-wrong/15 ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`} onClick={onRetrySave} type="button">
            もう一度送る
          </button>
        </div>
      )}

      {forgotCards.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-fg">まだの単語</h2>
          <p className="mt-1 text-xs text-fg-faint">明日、もう一度出ます。</p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {forgotCards.map(card => (
              <li key={card.lemma} className="flex items-baseline gap-4 py-3">
                <span className="w-36 shrink-0 font-reading text-[16px] text-fg">{card.surface}</span>
                <span className="min-w-0 flex-1 text-[13px] leading-relaxed text-fg-muted">{card.meaning_ja}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/**
        * 640px 未満では、張り付いた区画の地を画面の左右の端まで広げ、ボタンはふりかえりの幅の中に置く（% はふりかえりの幅、vw は画面の幅）。
        * ふりかえりの幅のままだと、左右に後ろの光が残り、暗い箱の縁が見えるため
        */}
      <BottomActionBar className="mt-8 flex flex-wrap justify-center gap-3 max-sm:mx-[calc(50%-50vw)] max-sm:px-[calc(50vw-50%)]" placement="page-bottom">
        <Button isBusy={isSaving || isRefreshing} onClick={() => startRefresh(() => router.refresh())}>
          {isSaving ? "保存しています…" : isRefreshing ? "読み込んでいます…" : "もう 1 回"}
        </Button>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
      </BottomActionBar>
    </div>
  )
}

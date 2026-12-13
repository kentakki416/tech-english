import type { GrammarChapter } from "@repo/api-schema"

import { ProPlanButtonLink } from "@/components/features/plan/ProPlanButtonLink"
import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { Skeleton } from "@/components/ui/Skeleton"
import { buildGrammarTestHref, formatGrammarMinutes, formatGrammarTestBestScore, type GrammarTestProgress } from "@/features/grammar/grammar-toc"
import { LOCKED_CHAPTER_UPSELL } from "@/features/plan/pro-upsell"

/**
 * 章末テストの自分の最高点と、合格していれば ✓ 合格を出す。まだ採点していなければ「未受験」を出す
 */
function GrammarTestBestScore({ test }: { test: GrammarTestProgress | null }) {
  const bestScore = test && formatGrammarTestBestScore(test)
  if (!test || !bestScore) return <span className="text-fg-muted">未受験</span>
  return (
    <>
      <span className="text-fg">{bestScore}</span>
      {test.is_passed && <span className="font-bold text-primary">✓ 合格</span>}
    </>
  )
}

/**
 * 章末テストのカード。問題の数・所要時間・自分の最高点と、章末テストへ進むボタンを出す。自分の記録を読み込む間（isLoading）は最高点の行だけを骨組みにする。
 * 今のプランで鍵のかかる章（isLocked）なら、錠前と Pro で受けられることを添え、ボタンを「Pro プランを見る」にする
 */
export function GrammarTestCard({ chapter, isLoading = false, isLocked = false, test }: { chapter: GrammarChapter, isLoading?: boolean, isLocked?: boolean, test: GrammarTestProgress | null }) {
  return (
    <Panel aria-labelledby="grammar-test-heading" className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-fg" id="grammar-test-heading">章末テスト</h2>
          {isLocked && (
            <span aria-hidden className="inline-flex items-center gap-1 rounded-full bg-select px-2.5 py-0.5 text-xs font-bold text-on-select">
              <svg className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              PRO
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-muted tabular-nums">{chapter.test.exercise_count} 問・{formatGrammarMinutes(chapter.test.minutes)}</p>
        {isLocked && <p className="mt-1 text-xs text-select">章末テストは Pro で受けられます</p>}
        {/**
          * 問題の数と行き先は目次から描けるので、読み込みを待つのは自分の記録の行だけにする
          */}
        <p className="mt-2 flex h-[1lh] items-center gap-2 text-sm tabular-nums">
          {isLoading ? <Skeleton className="h-3.5 w-24" /> : <GrammarTestBestScore test={test} />}
        </p>
      </div>
      {isLocked
        ? <ProPlanButtonLink className="shrink-0" upsell={LOCKED_CHAPTER_UPSELL} />
        : <ButtonLink className="shrink-0" href={buildGrammarTestHref(chapter.key)} variant="secondary">章末テストへ</ButtonLink>}
    </Panel>
  )
}

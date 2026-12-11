import type { GrammarChapter } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { Skeleton } from "@/components/ui/Skeleton"
import { buildGrammarTestHref, formatGrammarMinutes, formatGrammarTestBestScore, type GrammarTestProgress } from "@/features/grammar/grammar-toc"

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
 * 章末テストのカード。問題の数・所要時間・自分の最高点と、章末テストへ進むボタンを出す。自分の記録を読み込む間（isLoading）は最高点の行だけを骨組みにする
 */
export function GrammarTestCard({ chapter, isLoading = false, test }: { chapter: GrammarChapter, isLoading?: boolean, test: GrammarTestProgress | null }) {
  return (
    <Panel aria-labelledby="grammar-test-heading" className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-fg" id="grammar-test-heading">章末テスト</h2>
        <p className="mt-1 text-sm text-fg-muted tabular-nums">{chapter.test.exercise_count} 問・{formatGrammarMinutes(chapter.test.minutes)}</p>
        {/**
          * 問題の数と行き先は目次から描けるので、読み込みを待つのは自分の記録の行だけにする
          */}
        <p className="mt-2 flex h-[1lh] items-center gap-2 text-sm tabular-nums">
          {isLoading ? <Skeleton className="h-3.5 w-24" /> : <GrammarTestBestScore test={test} />}
        </p>
      </div>
      <ButtonLink className="shrink-0" href={buildGrammarTestHref(chapter.key)} variant="secondary">章末テストへ</ButtonLink>
    </Panel>
  )
}

import type { GrammarChapter } from "@repo/api-schema"

import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { Skeleton } from "@/components/ui/Skeleton"
import { buildGrammarTestHref, formatGrammarMinutes, type GrammarTestProgress } from "@/features/grammar/grammar-toc"

function GrammarTestBestScore({ exerciseCount, test }: { exerciseCount: number, test: GrammarTestProgress | null }) {
  if (test === null || test.best_correct_count === null) return <span className="text-fg-muted">未受験</span>
  return (
    <>
      <span className="text-fg">最高 {test.best_correct_count} / {exerciseCount}</span>
      {test.is_passed && <span className="font-bold text-primary">✓ 合格</span>}
    </>
  )
}

/**
 * isLoading は自分の記録を読み込む間。問題の数と行き先は目次から描けるので、記録の行だけを骨組みにする
 */
export function GrammarTestCard({ chapter, isLoading = false, test }: { chapter: GrammarChapter, isLoading?: boolean, test: GrammarTestProgress | null }) {
  return (
    <Panel aria-labelledby="grammar-test-heading" className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-fg" id="grammar-test-heading">章末テスト</h2>
        <p className="mt-1 text-sm text-fg-muted tabular-nums">{chapter.test.exercise_count} 問・{formatGrammarMinutes(chapter.test.minutes)}</p>
        <p className="mt-2 flex h-[1lh] items-center gap-2 text-sm tabular-nums">
          {isLoading ? <Skeleton className="h-3.5 w-24" /> : <GrammarTestBestScore exerciseCount={chapter.test.exercise_count} test={test} />}
        </p>
      </div>
      <ButtonLink className="shrink-0" href={buildGrammarTestHref(chapter.key)} variant="secondary">章末テストへ</ButtonLink>
    </Panel>
  )
}

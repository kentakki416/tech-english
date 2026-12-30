import type { Metadata } from "next"

import { GrammarAllChaptersFinishedCard } from "@/components/features/grammar/GrammarAllChaptersFinishedCard"
import { GrammarChapterList } from "@/components/features/grammar/GrammarChapterList"
import { GrammarContinueCard } from "@/components/features/grammar/GrammarContinueCard"
import { EmptyStateLumi } from "@/components/ui/MotionSettingLumi"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { buildGrammarPageMetadata } from "@/features/grammar/grammar-metadata"
import {
  buildGrammarPartValues,
  findGrammarRetakeTestAfterAllChapters,
  formatGrammarCatalogCount,
  hasUnfinishedLockedGrammarChapter,
  resolveGrammarContinueTarget,
  resolveGrammarStepAfterAllChapters,
} from "@/features/grammar/grammar-toc"
import { loadGrammarProgress } from "@/features/grammar/load-grammar-progress"

export const metadata: Metadata = buildGrammarPageMetadata({
  description: "エンジニアのための英文法の解説書。公式ドキュメントやエラーメッセージの例文で、技術文書を読むための文法を章ごとに学べます。解説はログインせずに読めます。",
  path: "/grammar",
  title: "文法",
})

/**
 * 文法の目次の画面。章と節の数、「続きから」のカード（見える章をすべて終えていれば、受け直しか読解の案内）と、部ごとの章のカードの一覧を表示する。
 * ログインしていなければ、何も始めていない人として出す。公開している章が無ければその案内を出す
 */
export default async function GrammarChaptersPage() {
  const [catalog, progress] = await Promise.all([grammarContentApi.getCatalog(), loadGrammarProgress()])
  const parts = buildGrammarPartValues(catalog, progress)
  const continueTarget = resolveGrammarContinueTarget(catalog, progress)

  return (
    <main className="mx-auto max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="text-[28px] leading-[1.3] font-bold text-fg">文法</h1>
        {parts.length > 0 && <p className="text-sm text-fg-muted tabular-nums">{formatGrammarCatalogCount(catalog)}</p>}
      </div>
      <p className="mt-1 text-[15px] text-fg-muted">技術文書を読むための文法を、章ごとに読んで確かめる</p>
      {parts.length === 0
        ? (
          <div className="mt-8 rounded-xl border border-dashed border-line-strong px-6 pt-3 pb-8 text-center sm:py-12">
            <EmptyStateLumi className="mx-auto" pose="idle" />
            <p className="mt-2 text-base font-medium text-fg sm:mt-4">公開している章はまだありません</p>
            <p className="mt-2 text-sm text-fg-muted">章が公開されると、ここに表示されます。</p>
          </div>
        )
        : (
          <>
            {continueTarget
              ? <GrammarContinueCard target={continueTarget} />
              : (
                <GrammarAllChaptersFinishedCard
                  step={resolveGrammarStepAfterAllChapters(findGrammarRetakeTestAfterAllChapters(catalog, progress), hasUnfinishedLockedGrammarChapter(catalog, progress))}
                />
              )}
            <GrammarChapterList parts={parts} />
          </>
        )}
    </main>
  )
}

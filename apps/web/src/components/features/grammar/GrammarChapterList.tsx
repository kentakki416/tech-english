"use client"

import { usePathname, useSearchParams } from "next/navigation"

import { Button } from "@/components/ui/Button"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { EmptyStateLumi } from "@/components/ui/MotionSettingLumi"
import { SegmentedControl } from "@/components/ui/SegmentedControl"
import { GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS, GRAMMAR_LEVEL_DISPLAY } from "@/features/grammar/grammar-labels"
import {
  filterGrammarChapters,
  type GrammarChapterStateFilter,
  type GrammarPartValue,
  parseGrammarChapterStateFilter,
} from "@/features/grammar/grammar-toc"

import { GrammarChapterCard } from "./GrammarChapterCard"

/**
 * 文法の章を部ごとにカードで並べ、章の状態（すべて・未着手・途中・完了）で絞り込む。絞り込みは URL の `?state=` から読み、
 * 当てはまる章が無ければ、絞り込みを解除するボタンを出す
 */
export function GrammarChapterList({ parts }: { parts: GrammarPartValue[] }) {
  const pathname = usePathname()
  const stateFilter = parseGrammarChapterStateFilter(useSearchParams().get("state"))
  /**
   * 章は多くても 30 ほどで、全部を描いても重くないので、手元で絞る
   */
  const visibleParts = parts
    .map(part => ({ ...part, chapters: filterGrammarChapters(part.chapters, stateFilter) }))
    .filter(part => part.chapters.length > 0)
  const visibleChapterCount = visibleParts.reduce((sum, part) => sum + part.chapters.length, 0)

  /**
   * 章の状態の絞り込みを替え、URL の `?state=` を書き換えた履歴を積む（すべてなら `?state=` を外す）。今と同じ値なら何もしない
   */
  const changeStateFilter = (next: GrammarChapterStateFilter) => {
    if (next === stateFilter) return
    /**
     * router.push は Server Component を取り直すので、履歴だけを積む（Next.js は history.pushState を useSearchParams に映す）。
     * 戻るボタンで前の絞り込みに戻れるよう、replaceState でなく pushState にする
     */
    window.history.pushState(null, "", next === "all" ? pathname : `${pathname}?state=${next}`)
  }

  return (
    <div className="mt-6 sm:mt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SegmentedControl label="章の状態" options={GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS} value={stateFilter} onChange={changeStateFilter} />
        <p aria-live="polite" className="text-sm text-fg-muted tabular-nums">{visibleChapterCount} 章</p>
      </div>
      {visibleChapterCount === 0
        ? (
      /**
             * 640px 未満はルミを文の左に置いて高さを詰め、375×667 でも「続きから」の下で解除のボタンを最初の画面に入れる
             */
          <div className="mt-4 flex items-center gap-4 rounded-xl border border-dashed border-line-strong p-4 sm:mt-6 sm:flex-col sm:gap-0 sm:py-12 sm:text-center">
            <EmptyStateLumi pose="think" />
            <div>
              <p className="text-base font-medium text-fg sm:mt-4">この状態の章はありません</p>
              <Button className="mt-2 sm:mt-5" variant="secondary" onClick={() => changeStateFilter("all")}>絞り込みを解除する</Button>
            </div>
          </div>
        )
        : visibleParts.map(part => (
          <section key={part.key} aria-labelledby={`grammar-part-${part.key}`} className="mt-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="text-lg font-bold text-fg" id={`grammar-part-${part.key}`}>{part.title}</h2>
              <DifficultyBadge label={GRAMMAR_LEVEL_DISPLAY[part.level].label} level={GRAMMAR_LEVEL_DISPLAY[part.level].level} />
            </div>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {part.chapters.map(chapter => <li key={chapter.key}><GrammarChapterCard chapter={chapter} /></li>)}
            </ul>
          </section>
        ))}
    </div>
  )
}

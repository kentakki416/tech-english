import type { GrammarChapter } from "@repo/api-schema"

import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { formatGrammarSectionKindCounts, formatGrammarMinutes } from "@/features/grammar/grammar-toc"

import { GrammarInlineText } from "./GrammarInlineText"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 文法の章のトップの扉（紙の地の見出し）。章の番号・名前・説明・節の数と種類・所要時間・章末テストの問題の数と、読んでいるルミを出す
 */
export function GrammarChapterCover({ chapter }: { chapter: GrammarChapter }) {
  // 難易度の札は紙の上でコントラストが足りないので、扉には入れず外に置く
  return (
    <header className="relative rounded-card bg-linear-to-b from-paper to-paper-deep px-5 py-6 text-ink shadow-[0_2px_0_var(--color-paper-edge)] sm:flex sm:items-center sm:gap-6 sm:px-10 sm:py-8">
      <div className="min-w-0 flex-1">
        <p className="flex items-end gap-3">
          <span className="pb-1 text-sm font-bold text-ink-muted">第 {chapter.number} 章</span>
          <span aria-hidden className="font-display text-[64px] leading-none font-black tabular-nums">{chapter.number}</span>
        </p>
        <h1 className="mt-3 text-[28px] leading-[1.4] font-bold"><LeadingHyphenNowrapText text={chapter.title} /></h1>
        <p className="mt-2 text-[15px] leading-[1.85] text-ink-muted"><GrammarInlineText isOnPaper text={chapter.description} /></p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted tabular-nums">
          <span>節 {chapter.sections.length}（{formatGrammarSectionKindCounts(chapter, "short")}）</span>
          <span>{formatGrammarMinutes(chapter.minutes)}</span>
          <span>章末テスト {chapter.test.exercise_count} 問</span>
        </p>
      </div>
      {/* 640px 未満はルミを番号の行の右に重ね、375×667 でも扉の下の主要ボタンを最初の画面に入れる */}
      <MotionSettingLumi isEager className="absolute top-4 right-4 size-[72px] sm:static sm:size-40" pose="read" size={160} />
    </header>
  )
}

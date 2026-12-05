import { Fragment } from "react"

import { splitInlineCode } from "@/components/features/passage/passage-text"
import { ButtonLink } from "@/components/ui/Button"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { buildGrammarChapterHref } from "@/features/grammar/grammar-toc"
import type { LearningPathUnit } from "@/features/path/path-labels"

/**
 * ユニット（文法の 1 章）の見出しの帯。章の説明は英語をバッククォートで囲んだ文字のまま届くので、そこだけコードの見た目にする
 */
export function PathUnitHeader({
  completedTileCount,
  unit,
}: {
  /**
   * ジャンプの演出がマスの色に合わせて増やせるよう、unit の completed_tile_count とは別に受ける
   */
  completedTileCount: number
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length

  return (
    <header className="grid gap-2.5 rounded-card bg-linear-135 from-unit-band-from to-unit-band-to px-[18px] py-4 shadow-[0_4px_0_var(--color-unit-band-lip)] ring-1 ring-select/25 ring-inset">
      <p className="font-display text-xs leading-none font-extrabold tracking-[0.12em] text-select">ユニット {unit.order}</p>
      <h3 className="text-[17px] leading-snug font-bold text-fg">{unit.title}</h3>
      <p className="text-sm leading-relaxed text-fg-muted">
        {splitInlineCode(unit.description).map((part, index) =>
          part.isCode
            ? <code key={index} className="rounded-[3px] bg-canvas/50 px-1 py-px font-code text-[0.88em] whitespace-nowrap text-fg">{part.text}</code>
            : <Fragment key={index}>{part.text}</Fragment>,
        )}
      </p>
      <div className="flex items-center gap-2.5 text-xs text-fg-muted">
        <ProgressBar className="flex-1" label={`ユニット ${unit.order} の進み具合`} size="sm" value={completedTileCount / Math.max(tileCount, 1)} />
        <span className="tabular-nums">{completedTileCount} / {tileCount}</span>
        <ButtonLink aria-label={`${unit.title}の文法ガイド`} className="ml-1" href={buildGrammarChapterHref(unit.chapter_key)} size="sm" variant="secondary">文法ガイド</ButtonLink>
      </div>
    </header>
  )
}

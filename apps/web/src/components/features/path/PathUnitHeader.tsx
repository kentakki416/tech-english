import { GrammarInlineText } from "@/components/features/grammar/GrammarInlineText"
import { PathUnitProgressBar } from "@/components/features/path/PathUnitProgressBar"
import { ButtonLink } from "@/components/ui/Button"
import { buildGrammarChapterHref } from "@/features/grammar/grammar-toc"
import type { LearningPathUnit } from "@/features/path/path-labels"
import { defineClassNames } from "@/libs/class-names"

export const UNIT_BAND_CLASS = defineClassNames("grid gap-2.5 rounded-card bg-linear-135 from-unit-band-from to-unit-band-to px-[18px] py-4 ring-1 ring-inset")

/**
 * 祝う演出をしていないときの、帯の下の厚みと藤色の細い縁
 */
export const UNIT_BAND_RESTING_CLASS = defineClassNames("shadow-[0_4px_0_var(--color-unit-band-lip)] ring-select/25")

/**
 * ユニット（文法の 1 章）の見出しの帯。ユニットの番号（全部埋まれば ✓）・題・説明・埋まったマスの数と進みのバーと、その章の文法ガイドへのボタンを出す
 */
export function PathUnitHeader({
  completedTileCount,
  isCelebrating,
  isCoveredByStickyBand,
  unit,
}: {
  /**
   * ジャンプの演出がマスの色に合わせて増やせるよう、unit の completed_tile_count とは別に受ける
   */
  completedTileCount: number
  /**
   * ユニットを終えた演出の間、縁を光らせ、進みのバーの受け皿から光の粒を散らす
   */
  isCelebrating: boolean
  /**
   * 上のバーと縮めた帯の間に帯の端が覗き、切れた帯に見えるので消す。見えないボタンを押さないよう、押せないようにもする（Tab では移れ、移ると帯が見える位置まで送られる）
   */
  isCoveredByStickyBand: boolean
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length

  return (
    <header className={`${UNIT_BAND_CLASS} [transition:box-shadow_600ms_var(--ease-out-soft),opacity_160ms_var(--ease-out-soft)] motion-reduce:[transition:opacity_160ms_var(--ease-out-soft)] ${isCoveredByStickyBand ? "pointer-events-none opacity-0" : ""} ${isCelebrating ? "shadow-[0_4px_0_var(--color-unit-band-lip),var(--shadow-glow-primary)] ring-primary" : UNIT_BAND_RESTING_CLASS}`}>
      <p className="font-display text-xs leading-none font-extrabold tracking-[0.12em] text-select">
        ユニット {unit.order}
        {completedTileCount === tileCount && <span className="ml-2 text-primary">✓<span className="sr-only">完了</span></span>}
      </p>
      <h3 className="text-[17px] leading-snug font-bold text-fg">{unit.title}</h3>
      <p className="text-sm leading-relaxed text-fg-muted"><GrammarInlineText text={unit.description} /></p>
      <div className="flex items-center gap-2.5 text-xs text-fg-muted">
        <PathUnitProgressBar className="flex-1" completedTileCount={completedTileCount} isCelebrating={isCelebrating} unit={unit} />
        <span className="tabular-nums">{completedTileCount} / {tileCount}</span>
        <ButtonLink aria-label={`${unit.title}の文法ガイド`} className="ml-1" href={buildGrammarChapterHref(unit.chapter_key)} size="sm" variant="secondary">文法ガイド</ButtonLink>
      </div>
    </header>
  )
}

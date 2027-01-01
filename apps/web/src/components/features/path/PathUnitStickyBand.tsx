import { PathUnitProgressBar } from "@/components/features/path/PathUnitProgressBar"
import { ButtonLink } from "@/components/ui/Button"
import { buildGrammarChapterHref } from "@/features/grammar/grammar-toc"
import type { LearningPathUnit } from "@/features/path/path-labels"
import { defineClassNames } from "@/libs/class-names"

/**
 * 強制カラーでは地のグラデーションと縁（ring）が消えて後ろのマスが透けるので、不透明な Canvas の地と CanvasText の枠に替える
 */
const BAND_CLASS = defineClassNames("relative flex h-12 items-center gap-2 rounded-[14px] bg-linear-135 from-unit-band-from/95 to-unit-band-to/95 px-3 shadow-float ring-1 ring-inset backdrop-blur-sm [transition:opacity_var(--sticky-band-swap-duration)_var(--ease-out-soft),translate_var(--sticky-band-swap-duration)_var(--ease-out-soft),box-shadow_600ms_var(--ease-out-soft)] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-glow-primary after:transition-opacity after:duration-[600ms] after:ease-out-soft sm:h-13 motion-reduce:[transition:opacity_var(--sticky-band-swap-duration)_var(--ease-out-soft)] motion-reduce:after:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]")

const HIDDEN_CLASS = defineClassNames("pointer-events-none -translate-y-2 opacity-0 motion-reduce:translate-y-0")

/**
 * 元の帯が上に隠れたときに、ボードの列の上に留める 1 行の帯。ユニットの番号・題・進みと文法ガイドへのボタンを出し、isShown が false の間は隠して押せないようにする
 */
export function PathUnitStickyBand({
  completedTileCount,
  isCelebrating,
  isShown,
  unit,
}: {
  completedTileCount: number
  isCelebrating: boolean
  isShown: boolean
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length

  return (
    // 見た目の複製なので読み上げから外し、キーボードと読み上げは元の帯のボタンを使う
    <div aria-hidden className={`${BAND_CLASS} ${isShown ? "" : HIDDEN_CLASS} ${isCelebrating ? "ring-primary after:opacity-100" : "ring-select/25 after:opacity-0"}`} inert={!isShown}>
      <p className="shrink-0 font-display text-[11px] leading-none font-extrabold tracking-[0.08em] text-select">
        ユニット {unit.order}
      </p>
      <p className="min-w-0 flex-1 truncate text-sm leading-normal font-bold text-fg">{unit.title}</p>
      {/* 進みの数はバーの上に重ねて、375px でも章の名前に 80px を残す */}
      <div className="grid w-13.5 shrink-0 gap-1 text-center text-xs leading-none text-fg-muted sm:w-20">
        <span className="tabular-nums">{completedTileCount} / {tileCount}</span>
        <PathUnitProgressBar completedTileCount={completedTileCount} isCelebrating={isCelebrating} unit={unit} />
      </div>
      <ButtonLink className="shrink-0" href={buildGrammarChapterHref(unit.chapter_key)} size="sm" tabIndex={-1} variant="secondary">文法ガイド</ButtonLink>
    </div>
  )
}

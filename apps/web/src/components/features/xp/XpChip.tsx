import type { Ref } from "react"

import { HUD_SLAB_CHIP_CLASS } from "@/components/ui/hud-chip-class-name"
import { ProgressRing } from "@/components/ui/ProgressRing"
import { formatXpAmount } from "@/features/xp/xp-labels"
import { calculateLevelProgress, describeXpHud, type XpLevel } from "@/features/xp/xp-level"

/**
 * レベルの輪に重ねた、満ちた輪に付ける印
 */
export const LEVEL_RING_FILL_ATTRIBUTE = "data-level-ring-fill"

/**
 * 今のレベルの数を「Lv」を添えて輪の中に出し、輪を次のレベルまでに貯めた割合だけ藤色で満たす（読み上げない）。
 * 輪の上に、満ちた輪を見えない形（LEVEL_RING_FILL_ATTRIBUTE の印）で重ねる
 */
function LevelRing({ level }: { level: XpLevel }) {
  return (
    <span aria-hidden className="inline-flex items-center gap-0.5">
      {/**
        * 幅 360px 未満では「Lv」を出さず、輪と数だけにして札を詰める
        */}
      <span className="text-[11px] font-bold text-fg-muted max-[360px]:hidden">Lv</span>
      <span className="relative grid">
        <ProgressRing ratio={calculateLevelProgress(level)} size="sm" tone="select">
          <span className="text-[11px] leading-none font-bold text-fg tabular-nums">{level.current}</span>
        </ProgressRing>
        <span className="absolute inset-0 opacity-0" {...{ [LEVEL_RING_FILL_ATTRIBUTE]: "" }}>
          <ProgressRing ratio={1} size="sm" tone="select" />
        </span>
      </span>
    </span>
  )
}

/**
 * XP の累計を「数 XP」で出す押せない HUD の札。level があれば前にレベルの輪を置く。0 XP の数字は、まだ灯っていない印として淡くする。
 * isStacked なら輪・数・単位を縦に積む。輪と数と単位は読み上げず、「累計 120 XP、レベル 4、次のレベルまで 30 XP」のように 1 つの文で読み上げる
 */
export function XpChip({ isStacked = false, level, ref, total }: { isStacked?: boolean, level: XpLevel | null, ref?: Ref<HTMLSpanElement>, total: number }) {
  return (
    <span ref={ref} className={`${HUD_SLAB_CHIP_CLASS} ${isStacked ? "flex-col gap-0.5 py-1.5" : "gap-1 py-0.5"}`}>
      {level !== null && <LevelRing level={level} />}
      <span aria-hidden className={isStacked ? "inline-flex flex-col items-center" : "inline-flex items-baseline gap-0.5"}>
        <span className={`text-base leading-5 font-bold tabular-nums ${total === 0 ? "text-fg-muted" : "text-select"}`}>{formatXpAmount(total)}</span>
        <span className="text-xs text-fg-muted">XP</span>
      </span>
      <span className="sr-only">{describeXpHud(total, level)}</span>
    </span>
  )
}

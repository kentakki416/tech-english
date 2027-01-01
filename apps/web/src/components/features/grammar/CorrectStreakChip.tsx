import { HUD_SLAB_CHIP_CLASS } from "@/components/ui/hud-chip-class-name"
import { describeCorrectStreak } from "@/features/grammar/correct-streak"

/**
 * 続けて正解した数（count）を「N 連続」で出す押せない札。isPopping なら出るときにはねる（動きを減らす設定では最後の形で出る）。
 * 数と「連続」は読み上げず、「3 問連続」の 1 つの文で読み上げる
 */
export function CorrectStreakChip({ count, isPopping }: { count: number, isPopping: boolean }) {
  return (
    <span className={`${HUD_SLAB_CHIP_CLASS} shrink-0 gap-1 py-0.5 ${isPopping ? "motion-safe:animate-completion-pop" : ""}`}>
      <span aria-hidden className="inline-flex items-baseline gap-0.5">
        <span className="text-base leading-5 font-bold text-correct tabular-nums">{count}</span>
        <span className="text-xs text-fg-muted">連続</span>
      </span>
      <span className="sr-only">{describeCorrectStreak(count)}</span>
    </span>
  )
}

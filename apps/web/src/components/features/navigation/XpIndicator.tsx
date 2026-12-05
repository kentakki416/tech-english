import { formatXpAmount } from "@/features/xp/xp-labels"

/**
 * isUnitBelow は単位を数字の下に置く。幅 72px のアイコンだけのサイドバーで、5 桁（「10,808 XP」）を横に並べるとはみ出すため
 */
export function XpIndicator({ isUnitBelow = false, total }: { isUnitBelow?: boolean, total: number }) {
  return (
    <span className={isUnitBelow ? "inline-flex flex-col items-center" : "inline-flex items-baseline gap-1"}>
      <span aria-hidden className="text-base font-bold text-select tabular-nums">{formatXpAmount(total)}</span>
      <span aria-hidden className="text-xs text-fg-muted">XP</span>
      <span className="sr-only">累計 {total} XP</span>
    </span>
  )
}

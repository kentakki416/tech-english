import { formatXpAmount } from "@/features/xp/xp-labels"

/**
 * XP の累計を「数 XP」で出し、読み上げでは「累計 N XP」と読む。0 XP の数字は、まだ灯っていない印として淡くする。isUnitBelow なら単位を数字の下に置く
 */
export function XpIndicator({ isUnitBelow = false, total }: { isUnitBelow?: boolean, total: number }) {
  /**
   * 幅 72px のアイコンだけのサイドバーで、5 桁（「10,808 XP」）を横に並べるとはみ出すので、isUnitBelow では単位を数字の下に置く
   */
  return (
    <span className={isUnitBelow ? "inline-flex flex-col items-center" : "inline-flex items-baseline gap-1"}>
      <span aria-hidden className={`text-base font-bold tabular-nums ${total === 0 ? "text-fg-muted" : "text-select"}`}>{formatXpAmount(total)}</span>
      <span aria-hidden className="text-xs text-fg-muted">XP</span>
      <span className="sr-only">累計 {total} XP</span>
    </span>
  )
}

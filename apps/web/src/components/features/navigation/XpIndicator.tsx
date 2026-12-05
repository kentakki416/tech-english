import { formatXpAmount } from "@/features/xp/xp-labels"

export function XpIndicator({ total }: { total: number }) {
  return (
    <span className="inline-flex items-baseline gap-1">
      <span aria-hidden className="text-base font-bold text-select tabular-nums">{formatXpAmount(total)}</span>
      <span aria-hidden className="text-xs text-fg-muted">XP</span>
      <span className="sr-only">累計 {total} XP</span>
    </span>
  )
}

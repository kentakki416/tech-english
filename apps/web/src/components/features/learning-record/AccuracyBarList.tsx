/**
 * この正答率未満の行は棒を淡くする（苦手の目安）
 */
const WEAK_ACCURACY_PERCENT = 70

export type AccuracyBarItem = { accuracyPercent: number | null, key: string, label: string }

/**
 * 正答率の行（名前・割合の棒・%）を並べ、WEAK_ACCURACY_PERCENT 未満の行は棒を淡くする。gridClassName は行の列の幅（名前・棒・% の 3 列）
 */
export function AccuracyBarList({ gridClassName, items }: { gridClassName: string, items: readonly AccuracyBarItem[] }) {
  return (
    <ul className="space-y-3">
      {items.map(item => (
        <li key={item.key} className={`grid items-center gap-3 text-sm ${gridClassName}`}>
          <span className="truncate text-fg-muted" title={item.label}>{item.label}</span>
          <span aria-hidden className="h-2 rounded-full bg-heat-0">
            {item.accuracyPercent !== null && (
              <span
                className={`block h-full rounded-full ${item.accuracyPercent < WEAK_ACCURACY_PERCENT ? "bg-primary/50" : "bg-primary"}`}
                style={{ width: `${item.accuracyPercent}%` }}
              />
            )}
          </span>
          <span className="text-right text-fg tabular-nums">{item.accuracyPercent === null ? "—" : `${item.accuracyPercent}%`}</span>
        </li>
      ))}
    </ul>
  )
}

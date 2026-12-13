import { InlineSeparator } from "@/components/ui/InlineSeparator"
import { buildXpTrendBars, hasAnyXp, type XpWeek } from "@/features/learning-record/learning-progress"

/**
 * XP の累計と今週の XP、直近 12 週の週ごとの XP を藤色の縦の棒で出す。今週の棒は濃く塗り、下に「今週」と添え、棒の上に XP の数を出す。
 * XP が 1 つも無ければ、棒の代わりに XP のため方を出す
 */
export function XpTrendChart({ thisWeekXp, totalXp, weeks }: { thisWeekXp: number, totalXp: number, weeks: readonly XpWeek[] }) {
  const bars = buildXpTrendBars(weeks)

  return (
    <section aria-labelledby="xp-trend-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-semibold text-fg" id="xp-trend-heading">XP の推移</h2>
        <p className="text-sm text-fg-muted">
          累計 <span className="font-display font-extrabold text-select tabular-nums">{totalXp} XP</span>
          <InlineSeparator size="sm" />
          今週 <span className="font-display font-extrabold text-select tabular-nums">{thisWeekXp} XP</span>
        </p>
      </div>
      {hasAnyXp(weeks) ? (
        <>
          <ol aria-label="直近 12 週の XP" className="mt-4 grid grid-cols-12 gap-1 sm:gap-2">
            {bars.map(bar => (
              <li key={bar.start} className="flex min-w-0 flex-col items-center">
                <span aria-hidden className={`h-4 text-[10px] tabular-nums ${bar.isThisWeek ? "font-bold text-fg" : "text-fg-muted"}`}>{bar.xp}</span>
                <div aria-hidden className="mt-1 flex h-24 w-full items-end justify-center border-b border-line">
                  <span className={`w-full max-w-7 rounded-t-sm ${bar.isThisWeek ? "bg-select" : "bg-select/55"}`} style={{ height: `${bar.heightPercent}%` }} />
                </div>
                <span aria-hidden className={`mt-1 h-4 text-[10px] whitespace-nowrap ${bar.isThisWeek ? "font-bold text-fg" : "text-fg-faint"}`}>{bar.label}</span>
                <span className="sr-only">{bar.description}</span>
              </li>
            ))}
          </ol>
          <p className="mt-1 text-[11px] text-fg-faint">1 本が 1 週（月曜〜日曜）。棒の上の数字がその週の XP、下の日付は週の始まりの日です。</p>
        </>
      ) : (
        <p className="mt-3 rounded-card border border-line bg-raised p-4 text-sm text-fg-muted">
          まだ XP はありません。問題を解く・単語帳で答える・文法の節を終えると、週ごとの XP がここに並びます。
        </p>
      )}
    </section>
  )
}

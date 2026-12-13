import type { GetUserStatsResponse } from "@repo/api-schema"

import { RescueExplanation } from "@/components/features/streak/RescueExplanation"
import { RescuePips } from "@/components/features/streak/RescuePips"
import { describeRecentDays, describeRescuesLeft } from "@/features/streak/streak-rescue"

/**
 * 連続学習日数と最長の日数、直近の日ごとに学習したか・救済でお休みにしたかのマスと救済の残り・しくみを出し、最後の日のマスは学習していれば光らせる。
 * isEmpty なら、まだ記録が無いことだけを出す
 */
export function StreakPanel({ isEmpty, streak }: { isEmpty: boolean, streak: GetUserStatsResponse["streak"] }) {
  const lastRecentDayIndex = streak.recent_days.length - 1

  return (
    <section className="p-5">
      <h2 className="text-sm text-fg-muted">連続学習日数</h2>
      {isEmpty ? (
        <p className="mt-2 text-sm text-fg-faint">まだ記録がありません。</p>
      ) : (
        <>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="text-3xl font-semibold text-fg tabular-nums">{streak.current}</span>
            <span className="text-sm text-fg-muted">日</span>
            <span className="ml-auto text-xs text-fg-faint">最長 {streak.longest} 日</span>
          </p>
          <div aria-label={describeRecentDays(streak.recent_days)} className="mt-3 flex gap-1" role="img">
            {streak.recent_days.map((day, index) => (
              <span
                key={day.date}
                className={`h-5 flex-1 rounded-[3px] ${
                  day.has_studied ? "bg-primary" : day.is_rescued ? "border border-select bg-select-wash" : "border border-line-strong"
                } ${day.has_studied && index === lastRecentDayIndex ? "shadow-glow-primary-sm" : ""}`}
              />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-fg-faint">
            <span>直近 14 日。藤色の枠は救済でお休みにした日</span>
            {streak.rescues_max > 0 && (
              <span className="inline-flex items-center gap-1.5 text-fg-muted">
                <RescuePips available={streak.rescues_available} max={streak.rescues_max} />
                {describeRescuesLeft(streak.rescues_available)}
              </span>
            )}
          </div>
          {streak.rescues_max > 0 && <RescueExplanation className="mt-3 border-t border-line pt-3" earnIntervalDays={streak.rescue_earn_interval_days} max={streak.rescues_max} />}
        </>
      )}
    </section>
  )
}

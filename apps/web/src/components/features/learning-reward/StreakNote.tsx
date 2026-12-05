import { describeStreakDay } from "@/features/learning-reward/completion-reaction"

/**
 * 明かりの点が灯る時刻は、置く側が --completion-delay で決める
 */
export function StreakNote({ days }: { days: number }) {
  return (
    <p className="flex items-center gap-2 text-sm text-fg">
      <span aria-hidden className="size-2.5 rounded-full bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on" style={{ animationDelay: "var(--completion-delay, 0ms)" }} />
      <span className="font-display text-base font-extrabold tabular-nums">{describeStreakDay(days)}</span>
      <span className="text-xs text-fg-muted">今日の学習を記録しました</span>
    </p>
  )
}

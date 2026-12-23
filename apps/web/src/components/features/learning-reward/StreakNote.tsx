import { describeStreakDay } from "@/features/learning-reward/completion-reaction"

/**
 * 連続学習日数と「今日の学習を記録しました」を、灯る明かりの点と並べて出す。1 行に収まらない幅では「今日の学習を記録しました」を次の行の中央に回す。
 * 点が灯る時刻は、置く側が CSS 変数 --completion-delay で決める（無ければすぐ）
 */
export function StreakNote({ days }: { days: number }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-fg">
      <span aria-hidden className="size-2.5 rounded-full bg-primary shadow-glow-primary-sm motion-safe:animate-lamp-on" style={{ animationDelay: "var(--completion-delay, 0ms)" }} />
      <span className="font-display text-base font-extrabold whitespace-nowrap tabular-nums">{describeStreakDay(days)}</span>
      <span className="text-xs text-fg-muted [word-break:auto-phrase]">今日の学習を記録しました</span>
    </p>
  )
}

import { RescuePips, type StreakRescueCount } from "@/components/features/streak/RescuePips"

/**
 * 炎は Duolingo の印として知られているので使わず、明かりの点で示す。0 日の数字は淡くし、まだ灯っていない印に見せる。
 * 点と数字と救済の印は読み上げず、同じ意味を 1 つの文で読み上げる（role の無い span の aria-label は ARIA 1.2 で禁止されていて、読まれないことがあるため）。
 * isRescueBelow は救済の印を日数の下に置く。幅 72px のアイコンだけのサイドバーで、横に並べるとはみ出すため
 */
export function StreakIndicator({
  current,
  hasStudiedToday,
  isRescueBelow = false,
  rescues,
}: {
  current: number
  hasStudiedToday: boolean
  isRescueBelow?: boolean
  rescues?: StreakRescueCount
}) {
  const hasRescues = rescues !== undefined && rescues.max > 0
  return (
    <span className={isRescueBelow ? "inline-flex flex-col items-center gap-1.5" : "inline-flex items-center gap-1.5"}>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
        {/**
          * 数字は Rubik（font-display）にしない。ナビは全ページに出るので、Rubik を使わないページでも字形（35KB）を読み込み、
          * 最初の表示が遅れる（Lighthouse のモバイルで Performance が 3 点ほど下がる）
          */}
        <span aria-hidden className={`text-base font-bold tabular-nums ${current === 0 ? "text-fg-muted" : "text-fg"}`}>{current}</span>
        <span aria-hidden className="text-xs text-fg-muted">日</span>
      </span>
      {hasRescues && <RescuePips available={rescues.available} max={rescues.max} />}
      <span className="sr-only">
        連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}{hasRescues ? `。救済は残り ${rescues.available} つ` : ""}
      </span>
    </span>
  )
}

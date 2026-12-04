/**
 * 炎は Duolingo の印として知られているので使わず、明かりの点で示す。
 * 点と数字は読み上げず、同じ意味を 1 つの文で読み上げる（role の無い span の aria-label は ARIA 1.2 で禁止されていて、読まれないことがあるため）
 */
export function StreakIndicator({ current, hasStudiedToday }: { current: number, hasStudiedToday: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
      {/**
        * 数字は Rubik（font-display）にしない。ナビは全ページに出るので、Rubik を使わないページでも字形（35KB）を読み込み、
        * 最初の表示が遅れる（Lighthouse のモバイルで Performance が 3 点ほど下がる）
        */}
      <span aria-hidden className="text-base font-bold text-fg tabular-nums">{current}</span>
      <span aria-hidden className="text-xs text-fg-muted">日</span>
      <span className="sr-only">連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}</span>
    </span>
  )
}

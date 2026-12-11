/**
 * 連続学習日数を、明かりの点と「N 日」で出し、今日学習していれば点を光らせる。
 * 点と数字は読み上げず、「連続学習 N 日。今日は学習済み」のように同じ意味を 1 つの文で読み上げる
 */
export function StreakIndicator({ current, hasStudiedToday }: { current: number, hasStudiedToday: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {/**
        * 炎は Duolingo の印として知られているので使わず、明かりの点で示す
        */}
      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
      {/**
        * 数字は Rubik（font-display）にしない。ナビは全ページに出るので、Rubik を使わないページでも字形（35KB）を読み込み、
        * 最初の表示が遅れる（Lighthouse のモバイルで Performance が 3 点ほど下がる）
        */}
      <span aria-hidden className="text-base font-bold text-fg tabular-nums">{current}</span>
      <span aria-hidden className="text-xs text-fg-muted">日</span>
      {/**
        * aria-label でなく読み上げだけの文で伝える。role の無い span の aria-label は ARIA 1.2 で禁止されていて、読まれないことがあるため
        */}
      <span className="sr-only">連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}</span>
    </span>
  )
}

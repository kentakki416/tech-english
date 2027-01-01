import { RescuePips, type StreakRescueCount } from "@/components/features/streak/RescuePips"
import { STREAK_HUD_LAMP_ATTRIBUTE } from "@/components/features/streak/streak-hud-hold"
import { describeRescuesLeft } from "@/features/streak/streak-rescue"

/**
 * 連続学習日数を、明かりの点と「N 日」で出し、今日学習していれば点を灯す。0 日の数字は、まだ灯っていない印として淡くする。
 * 救済があれば残りの数を印で出し、isRescueBelow なら印を日数の下に詰めて置く。
 * 点と数字と救済の印は読み上げず、「連続学習 N 日。今日は学習済み。救済は残り N つです」のように同じ意味を 1 つの文で読み上げる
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
  // ナビの HUD の札（高さ 36px）に日数と救済の印を縦に収めるため、isRescueBelow では行の高さと間を詰める
  return (
    <span className={isRescueBelow ? "inline-flex flex-col items-center gap-1" : "inline-flex items-center gap-1.5"}>
      <span className="inline-flex items-center gap-1.5">
        {/* 炎は Duolingo の印として知られているので使わず、明かりの点で示す */}
        <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} {...{ [STREAK_HUD_LAMP_ATTRIBUTE]: "" }} />
        {/*
          * 数字は Rubik（font-display）にしない。ナビは全ページに出るので、Rubik を使わないページでも字形のファイルを読み込み、
          * 最初の表示が遅れる（Lighthouse のモバイルで Performance が 3 点ほど下がる）
          */}
        <span aria-hidden className={`text-base font-bold tabular-nums ${isRescueBelow ? "leading-5" : "leading-6"} ${current === 0 ? "text-fg-muted" : "text-fg"}`}>{current}</span>
        <span aria-hidden className="text-xs text-fg-muted">日</span>
      </span>
      {hasRescues && <RescuePips available={rescues.available} max={rescues.max} />}
      {/* aria-label でなく読み上げだけの文で伝える。role の無い span の aria-label は ARIA 1.2 で禁止されていて、読まれないことがあるため */}
      <span className="sr-only">
        連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}{hasRescues ? `。${describeRescuesLeft(rescues.available)}` : ""}
      </span>
    </span>
  )
}

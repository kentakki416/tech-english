import { LIGHT_BURST_MAX_DELAY_MS, LightBurst } from "@/components/features/path/LightBurst"
import { STREAK_LAMP_LIGHTING_CLASS } from "@/components/features/streak/light-streak-chip"
import { describeStreakDay, STREAK_DAY_WORDS } from "@/features/learning-reward/completion-reaction"
import { STREAK_LAMP_MS } from "@/features/streak/streak-lamp"
import { defineClassNames } from "@/libs/class-names"

import type { StreakLampPhase } from "./use-streak-lamp"

const LAMP_BURST_COUNT = 6

/**
 * 16px の明かりから、明かり 2 つ分ほど外まで粒を飛ばす大きさ（ルミを 160px で出すときを 1 とする）
 */
const LAMP_BURST_SCALE = 0.3

/**
 * 粒 1 つの長さ。いちばん遅れて出る粒も、明かりが灯り終えるまでに消える
 */
const LAMP_BURST_MS = STREAK_LAMP_MS - LIGHT_BURST_MAX_DELAY_MS

/**
 * 消えた明かりに重ねる、灯った明かり
 */
const LIT_LAMP_CLASS: Record<StreakLampPhase, string> = defineClassNames({
  lighting: STREAK_LAMP_LIGHTING_CLASS,
  lit: "",
  unlit: "opacity-0",
})

/**
 * 前の日の数を上に重ねた日数の列。unlit では前の日の数を窓に出す
 */
const DAY_COLUMN_CLASS: Record<StreakLampPhase, string> = defineClassNames({
  lighting: "motion-safe:animate-streak-day-flip",
  lit: "",
  unlit: "translate-y-full",
})

/**
 * 連続学習日数と「今日の学習を記録しました」を、16px の明かりと並べて出す。1 行に収まらない幅では「今日の学習を記録しました」を次の行の中央に回す。
 * phase が unlit なら消えた明かりと前の日の日数（days − 1）、lighting なら明かりが灯って光の粒を出し、日数が前の日の数からめくれる動き、lit なら灯った明かりと days を出す。
 * 日数は「連続 N 日目」の 1 つの文で読み上げる
 */
export function StreakNote({ days, phase }: { days: number, phase: StreakLampPhase }) {
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-fg">
      <span aria-hidden className="relative size-4 shrink-0">
        <span className="absolute inset-0 rounded-full border-2 border-fg-faint" />
        <span className={`absolute inset-0 rounded-full bg-primary shadow-glow-primary-md ${LIT_LAMP_CLASS[phase]}`} />
        <span className="absolute top-1/2 left-1/2">
          <LightBurst count={LAMP_BURST_COUNT} durationMs={LAMP_BURST_MS} isPlaying={phase === "lighting"} scale={LAMP_BURST_SCALE} />
        </span>
      </span>
      <span className="sr-only">{describeStreakDay(days)}</span>
      <span aria-hidden className="font-display text-base font-extrabold whitespace-nowrap tabular-nums">
        {STREAK_DAY_WORDS.before}{" "}
        {/* 窓の外（上）に置いた前の日の数は、窓で切って見せない */}
        <span className="inline-flex overflow-clip">
          <span className={`relative ${DAY_COLUMN_CLASS[phase]}`}>
            {/* 桁が増える日（9 → 10 日など）は前の日の数が窓より狭いので、空きを左右に分ける */}
            <span className="absolute inset-x-0 bottom-full text-center">{days - 1}</span>
            {days}
          </span>
        </span>
        {" "}{STREAK_DAY_WORDS.after}
      </span>
      <span className="text-xs text-fg-muted [word-break:auto-phrase]">今日の学習を記録しました</span>
    </p>
  )
}

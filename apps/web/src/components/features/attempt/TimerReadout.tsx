import { formatSeconds } from "@/libs/format"

/**
 * 残り時間の状態。残りが制限時間の 20% 以下で warning、0 未満で overtime（0 になっても止めずに超過を数える）
 */
export type TimerPhase = "normal" | "overtime" | "warning"

const WARNING_RATIO = 0.2

export const determineTimerPhase = (remainingSeconds: number, timeLimitSeconds: number): TimerPhase =>
  remainingSeconds < 0 ? "overtime" : remainingSeconds <= timeLimitSeconds * WARNING_RATIO ? "warning" : "normal"

const PHASE_TEXT_CLASS: Record<TimerPhase, string> = {
  normal: "text-fg",
  overtime: "text-wrong",
  warning: "text-warning",
}

/**
 * 色覚の型によっては段階の色を見分けにくいので、色だけで伝えず、数字の前の文字も段階ごとに変える
 */
const PHASE_LABEL: Record<TimerPhase, string> = {
  normal: "残り",
  overtime: "超過",
  warning: "残りわずか",
}

/**
 * isPending の間（端末の経過を戻す前）は数字を出さない（保存していた値に飛ぶのを見せない）
 */
export function TimerReadout({
  isPending,
  remainingSeconds,
  timeLimitSeconds,
}: {
  isPending: boolean
  remainingSeconds: number
  timeLimitSeconds: number
}) {
  const phase = determineTimerPhase(remainingSeconds, timeLimitSeconds)
  const isOvertime = phase === "overtime"
  return (
    <>
      <div aria-live="off" className={`flex items-baseline gap-1.5 tabular-nums ${PHASE_TEXT_CLASS[phase]}`} role="timer">
        <span className="text-[11px] text-fg-muted">{PHASE_LABEL[phase]}</span>
        <span className={`text-lg font-semibold tracking-tight ${isPending ? "invisible" : ""}`}>
          {isOvertime ? `+${formatSeconds(-remainingSeconds)}` : formatSeconds(remainingSeconds)}
        </span>
      </div>
      {/**
        * タイマーは毎秒読み上げないよう aria-live を切っているので、残りわずかになったことだけを別に 1 回知らせる
        */}
      <span className="sr-only" role="status">{phase === "warning" ? "残り時間がわずかです" : ""}</span>
    </>
  )
}

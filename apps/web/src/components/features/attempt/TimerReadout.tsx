import { useEffect, useRef } from "react"

import { defineClassNames } from "@/libs/class-names"
import { formatSeconds } from "@/libs/format"

import { determineTimerPhase, type TimerPhase } from "./timer-phase"

const PHASE_TEXT_CLASS: Record<TimerPhase, string> = defineClassNames({
  normal: "text-fg",
  overtime: "text-wrong",
  warning: "text-warning",
})

/**
 * 色覚の型によっては段階の色を見分けにくいので、色だけで伝えず、数字の前の文字も段階ごとに変える
 */
const PHASE_LABEL: Record<TimerPhase, string> = {
  normal: "残り",
  overtime: "超過",
  warning: "残りわずか",
}

/**
 * 解答の残り時間（0 を過ぎたら超過した時間）を、段階（残り・残りわずか・超過）ごとの色と文字で表示し、残りわずかになったら読み上げで 1 回知らせる。
 * isPending の間は数字を隠す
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
  const isWarning = phase === "warning"
  const statusRef = useRef<HTMLSpanElement>(null)

  /**
   * 読み上げは、すでにある領域の中身が変わったときにだけ起きる。再開して最初から残りわずかのときも知らせるよう、領域を空で作ってから描いた後に文を入れる
   */
  useEffect(() => {
    if (statusRef.current) statusRef.current.textContent = isWarning ? "残り時間がわずかです" : ""
  }, [isWarning])

  return (
    <>
      <div aria-live="off" className={`flex items-baseline gap-1.5 tabular-nums ${PHASE_TEXT_CLASS[phase]}`} role="timer">
        <span className="text-[11px] text-fg-muted">{PHASE_LABEL[phase]}</span>
        {/**
          * isPending の間（端末の経過を戻す前）は、保存していた値に飛ぶのを見せないよう数字を隠す
          */}
        <span className={`text-lg font-semibold tracking-tight ${isPending ? "invisible" : ""}`}>
          {isOvertime ? `+${formatSeconds(-remainingSeconds)}` : formatSeconds(remainingSeconds)}
        </span>
      </div>
      {/**
        * タイマーは毎秒読み上げないよう aria-live を切っているので、残りわずかになったことだけを別に 1 回知らせる
        */}
      <span className="sr-only" ref={statusRef} role="status" />
    </>
  )
}

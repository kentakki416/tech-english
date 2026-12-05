import { formatXpAmount } from "@/features/xp/xp-labels"
import { formatSeconds } from "@/libs/format"

export type CompletionStatFormat = "count" | "duration" | "xp"

export const formatCompletionStatValue = (format: CompletionStatFormat, value: number): string => {
  switch (format) {
  case "count":
    return String(value)
  case "duration":
    return formatSeconds(value)
  case "xp":
    return value === 0 ? "0" : `+${formatXpAmount(value)}`
  }
}

/**
 * 時間は 0:00 から数えるとタイマーが動いているように見えるので、数えずに最後の値で出す
 */
export const shouldCountUpStat = (format: CompletionStatFormat): boolean => format !== "duration"

/**
 * 超過したかは api の is_overtime で決める。経過と制限の差は超過の長さを出すのにだけ使う
 */
export const describeTimeLimitNote = ({
  elapsedSeconds,
  isOvertime,
  timeLimitSeconds,
}: {
  elapsedSeconds: number
  isOvertime: boolean
  timeLimitSeconds: number
}): string => (isOvertime ? `${formatSeconds(elapsedSeconds - timeLimitSeconds)} 超過` : `制限 ${formatSeconds(timeLimitSeconds)}`)

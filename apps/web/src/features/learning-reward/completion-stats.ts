import { formatXpAmount } from "@/features/xp/xp-labels"
import { formatSeconds } from "@/libs/format"

export type CompletionStatFormat = "count" | "duration" | "xp"

/**
 * 完了の画面の数字（数・時間・XP）を、format に合わせた表示の文字にする。時間は `m:ss`、XP は 0 なら `0`、それ以外は `+` を付けて桁を区切る
 */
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
 * 完了の画面の数字を、数え上げて出すかを返す。時間は 0:00 から数えるとタイマーが動いているように見えるので、数えずに最後の値で出す
 */
export const shouldCountUpStat = (format: CompletionStatFormat): boolean => format !== "duration"

/**
 * 制限時間の注記を作る。超過していれば（isOvertime）超過した長さの「m:ss 超過」、していなければ「制限 m:ss」を返す。
 * 超過したかは api の is_overtime で決め、経過と制限の差は超過の長さを出すのにだけ使う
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

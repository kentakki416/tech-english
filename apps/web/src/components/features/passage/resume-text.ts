import { formatSeconds } from "@/libs/format"

export type RemainingParts = {
  label: "残り" | "超過"
  value: string
}

/**
 * 解答の残り秒数を、名前（残り・超過）と値（分:秒。超過なら + を付けた超過の時間）に分けて返す
 */
export const describeRemaining = (remainingSeconds: number): RemainingParts =>
  remainingSeconds < 0
    ? { label: "超過", value: `+${formatSeconds(-remainingSeconds)}` }
    : { label: "残り", value: formatSeconds(remainingSeconds) }

/**
 * 解答の残り秒数を「残り 4:12」「超過 +1:05」のような 1 つの文にして返す
 */
export const buildRemainingText = (remainingSeconds: number): string => {
  const { label, value } = describeRemaining(remainingSeconds)
  return `${label} ${value}`
}

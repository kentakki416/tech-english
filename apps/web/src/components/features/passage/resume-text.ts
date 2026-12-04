import { formatSeconds } from "@/libs/format"

export type RemainingParts = {
  label: "残り" | "超過"
  value: string
}

export const describeRemaining = (remainingSeconds: number): RemainingParts =>
  remainingSeconds < 0
    ? { label: "超過", value: `+${formatSeconds(-remainingSeconds)}` }
    : { label: "残り", value: formatSeconds(remainingSeconds) }

export const buildRemainingText = (remainingSeconds: number): string => {
  const { label, value } = describeRemaining(remainingSeconds)
  return `${label} ${value}`
}

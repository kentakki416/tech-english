import { formatSeconds } from "@/libs/format"

const HOUR_MS = 60 * 60 * 1000

export type RemainingParts = {
  label: "残り" | "超過"
  value: string
}

export type ExpirySummary = {
  hours: number | null
  isSoon: boolean
}

export const describeRemaining = (remainingSeconds: number): RemainingParts =>
  remainingSeconds < 0
    ? { label: "超過", value: `+${formatSeconds(-remainingSeconds)}` }
    : { label: "残り", value: formatSeconds(remainingSeconds) }

export const buildRemainingText = (remainingSeconds: number): string => {
  const { label, value } = describeRemaining(remainingSeconds)
  return `${label} ${value}`
}

/**
 * 時間は切り上げる。1 時間未満は時間を出さず（`hours` が null）、期限が近いことにする
 */
export const summarizeExpiry = (remainingMs: number): ExpirySummary =>
  remainingMs < HOUR_MS ? { hours: null, isSoon: true } : { hours: Math.ceil(remainingMs / HOUR_MS), isSoon: false }

export const buildExpiryText = (remainingMs: number): string => {
  const { hours } = summarizeExpiry(remainingMs)
  return hours === null ? "あと 1 時間以内に期限切れになります。" : `あと ${hours} 時間で期限切れになります。`
}

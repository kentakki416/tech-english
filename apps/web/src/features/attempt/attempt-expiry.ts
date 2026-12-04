const HOUR_MS = 60 * 60 * 1000

export type ExpirySummary = { hours: number, isSoon: false } | { isSoon: true }

/**
 * 時間は切り上げる。1 時間未満は時間を出さず、期限が近いことにする
 */
export const summarizeExpiry = (remainingMs: number): ExpirySummary =>
  remainingMs < HOUR_MS ? { isSoon: true } : { hours: Math.ceil(remainingMs / HOUR_MS), isSoon: false }

export const describeAttemptExpiry = (remainingMs: number): string => {
  const expiry = summarizeExpiry(remainingMs)
  return expiry.isSoon ? "あと 1 時間以内に期限切れになります。" : `あと ${expiry.hours} 時間で期限切れになります。`
}

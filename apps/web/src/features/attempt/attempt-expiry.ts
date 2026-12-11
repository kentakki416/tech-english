const HOUR_MS = 60 * 60 * 1000

export type ExpirySummary = { hours: number, isSoon: false } | { isSoon: true }

/**
 * 挑戦の期限までの残りを、表示のための要約にする。1 時間未満なら期限が近いこと（isSoon）だけを、それ以上なら残りの時間（切り上げ）を返す
 */
export const summarizeExpiry = (remainingMs: number): ExpirySummary =>
  remainingMs < HOUR_MS ? { isSoon: true } : { hours: Math.ceil(remainingMs / HOUR_MS), isSoon: false }

/**
 * 挑戦の期限までの残りを、「あと N 時間で期限切れになります。」の文にする。1 時間未満は「あと 1 時間以内に期限切れになります。」
 */
export const describeAttemptExpiry = (remainingMs: number): string => {
  const expirySummary = summarizeExpiry(remainingMs)
  return expirySummary.isSoon ? "あと 1 時間以内に期限切れになります。" : `あと ${expirySummary.hours} 時間で期限切れになります。`
}

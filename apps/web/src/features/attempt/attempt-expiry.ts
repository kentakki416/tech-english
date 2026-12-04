const HOUR_MS = 60 * 60 * 1000

/**
 * 期限までの残りを時間に切り上げた文。1 時間未満は「1 時間以内」
 */
export const describeAttemptExpiry = (remainingMs: number): string =>
  remainingMs < HOUR_MS
    ? "あと 1 時間以内に期限切れになります。"
    : `あと ${Math.ceil(remainingMs / HOUR_MS)} 時間で期限切れになります。`

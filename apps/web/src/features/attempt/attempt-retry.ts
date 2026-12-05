import type { AttemptPassage, ExpiredAttempt } from "@repo/api-schema"

/**
 * 公開中でない問題は開始確認が 404 になるので、もう一度解く先を作らない
 */
export const buildRetryHref = (passage: Pick<AttemptPassage, "id" | "is_published">): string | null =>
  passage.is_published ? `/passages/${passage.id}` : null

/**
 * 期限切れの挑戦の結果の URL を開いたときの行き先
 */
export const buildExpiredAttemptRedirectHref = (attempt: Pick<ExpiredAttempt, "id" | "passage">): string =>
  `/passages/${attempt.passage.id}`

import type { AttemptPassage } from "@repo/api-schema"

/**
 * 公開中でない問題は開始確認が 404 になるので、もう一度解く先を作らない
 */
export const buildRetryHref = (passage: Pick<AttemptPassage, "id" | "is_published">): string | null =>
  passage.is_published ? `/passages/${passage.id}` : null

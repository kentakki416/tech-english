"use client"

import type { ErrorInfo } from "next/error"

import { LoadErrorScreen } from "@/components/ui/FallbackScreen"

/**
 * グループのレイアウト（ナビ）は残り、ほかの画面へはナビから移れるので、ホームへのリンクは置かない（ホームで押すと同じ URL で何も起きない）
 */
export default function WithNavError({ error, unstable_retry }: ErrorInfo & { error: { digest?: string } }) {
  return <LoadErrorScreen digest={error.digest} onRetry={unstable_retry} />
}

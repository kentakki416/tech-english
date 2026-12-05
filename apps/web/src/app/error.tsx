"use client"

import type { ErrorInfo } from "next/error"

import { ButtonLink } from "@/components/ui/Button"
import { LoadErrorScreen } from "@/components/ui/FallbackScreen"

/**
 * ナビの外の画面のエラー。ナビが無いので、ほかの画面へ移る道としてホームへのリンクを置く
 */
export default function RootError({ error, unstable_retry }: ErrorInfo & { error: { digest?: string } }) {
  return (
    <LoadErrorScreen digest={error.digest} onRetry={unstable_retry}>
      <ButtonLink href="/" variant="secondary">ホームへ戻る</ButtonLink>
    </LoadErrorScreen>
  )
}

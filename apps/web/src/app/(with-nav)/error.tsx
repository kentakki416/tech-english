"use client"

import type { ErrorInfo } from "next/error"

import { LoadErrorScreen } from "@/components/ui/FallbackScreen"

/**
 * ナビのある画面の読み込みに失敗したときに、読み込めなかったことと「もう一度読み込む」ボタンを表示する。ボタンを押すと unstable_retry で取得からやり直す
 */
export default function WithNavError({ error, unstable_retry }: ErrorInfo & { error: { digest?: string } }) {
  /**
   * グループのレイアウト（ナビ）は残り、ほかの画面へはナビから移れるので、ホームへのリンクは置かない（ホームで押すと同じ URL で何も起きない）
   */
  return <LoadErrorScreen digest={error.digest} onRetry={unstable_retry} />
}

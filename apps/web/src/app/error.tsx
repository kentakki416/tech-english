"use client"

import type { ErrorInfo } from "next/error"

import { ButtonLink } from "@/components/ui/Button"
import { LoadErrorScreen } from "@/components/ui/FallbackScreen"

/**
 * ナビの外の画面の読み込みに失敗したときに、読み込めなかったことと「もう一度読み込む」ボタン、ホームへ戻るリンクを表示する。
 * もう一度読み込むボタンを押すと unstable_retry で取得からやり直す
 */
export default function RootError({ error, unstable_retry }: ErrorInfo & { error: { digest?: string } }) {
  /**
   * ナビが無いので、ほかの画面へ移る道としてホームへのリンクを置く
   */
  return (
    <LoadErrorScreen digest={error.digest} onRetry={unstable_retry}>
      <ButtonLink href="/" variant="secondary">ホームへ戻る</ButtonLink>
    </LoadErrorScreen>
  )
}

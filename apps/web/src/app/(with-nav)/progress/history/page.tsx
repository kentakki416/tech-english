import type { Metadata } from "next"

import { HistoryList } from "@/components/features/learning-record/HistoryList"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "学習履歴",
}

/**
 * 学習履歴の頁。提出した挑戦の 1 ページ目（新しい順）を取得し、見出しと説明、挑戦の一覧（「さらに表示」で続きを読む）を表示する
 */
export default async function HistoryPage() {
  /**
   * 削除済みユーザーの access token では 401 になる。ナビの取得より先に返っても、ログイン画面へ移す
   */
  const firstPage = await learningRecordApi.getAttempts().catch(redirectIfSessionRejected)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">学習履歴</h1>
      <p className="mt-1 text-sm text-fg-muted">提出した挑戦を新しい順に表示しています。</p>
      <HistoryList initialAttempts={firstPage.attempts} initialNextCursor={firstPage.next_cursor} />
    </main>
  )
}

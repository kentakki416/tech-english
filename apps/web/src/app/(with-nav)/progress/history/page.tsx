import type { Metadata } from "next"

import { HistoryList } from "@/components/features/learning-record/HistoryList"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "学習履歴",
}

/**
 * 学習履歴の頁。学習した日の 1 ページ目（新しい順）を取得し、見出しと説明、日ごとの読解・文法・単語帳の一覧（「さらに表示」で続きを読む）を表示する
 */
export default async function HistoryPage() {
  /**
   * 削除済みユーザーの access token では 401 になる。ナビの取得より先に返っても、ログイン画面へ移す
   */
  const firstPage = await learningRecordApi.getHistory().catch(redirectIfSessionRejected)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">学習履歴</h1>
      <p className="mt-1 text-sm text-fg-muted">読解・文法・単語帳の学習を、日ごとに新しい順で表示しています。</p>
      <HistoryList initialDays={firstPage.days} initialNextCursor={firstPage.next_cursor} />
    </main>
  )
}

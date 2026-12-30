import type { Metadata } from "next"

import { LoadingWaitPreview } from "./LoadingWaitPreview"

export const metadata: Metadata = {
  title: "読み込み中の待ち",
}

/**
 * 読み込み中の待ちの見本の画面。見出しと、待ちの表示が替わる時間の案内の下に、待ちの見本を表示する
 */
export default function LoadingWaitPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">読み込み中の待ち</h1>
      <p className="mt-1 text-sm text-fg-muted">開いてから 1 秒でルミ（または明かりの点）、5 秒で文が替わり、10 秒で「もう一度読み込む」が出ます。</p>
      <LoadingWaitPreview />
    </main>
  )
}

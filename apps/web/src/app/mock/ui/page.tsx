import type { Metadata } from "next"

import { UiCatalog } from "./UiCatalog"

export const metadata: Metadata = {
  title: "部品の一覧",
}

/**
 * UI の部品の見本の画面。見出しと確かめ方の案内の下に、部品の一覧を表示する
 */
export default function UiCatalogPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">部品の一覧</h1>
      <p className="mt-1 text-sm text-fg-muted">ホバー・押下・フォーカスは、マウスと Tab で確かめます。</p>
      <UiCatalog />
    </main>
  )
}

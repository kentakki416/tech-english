import type { Metadata } from "next"

import { FireflyCagePreview } from "./FireflyCagePreview"

export const metadata: Metadata = {
  title: "蛍籠",
}

/**
 * 蛍籠の見本の画面。見出しの下に、蛍籠の形と動きの見本を表示する
 */
export default function FireflyCagePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">蛍籠</h1>
      <FireflyCagePreview />
    </main>
  )
}

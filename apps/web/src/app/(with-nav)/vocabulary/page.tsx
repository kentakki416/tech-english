import type { Metadata } from "next"

import { VocabularySummaryPanel } from "@/components/features/vocabulary/VocabularySummaryPanel"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "単語帳",
}

/**
 * 単語帳のトップの頁。見出しと説明、今日の復習と単語の数、今日の 1 枚目の表を見本にしたカードの束を表示する
 */
export default async function VocabularyPage() {
  /**
   * カードの束の見本に今日の 1 枚目の表を出すため、1 回分も一緒に取る（読み取りだけで何も書き込まない）。
   * 1 回分の取得に失敗しても、見本の 1 枚目を出さないだけでトップは出す
   */
  const [summary, vocabularySession] = await Promise.all([
    vocabularyApi.getSummary().catch(redirectIfSessionRejected),
    vocabularyApi.getSession().catch(() => null),
  ])

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">単語帳</h1>
      <p className="mt-1 text-sm text-fg-muted">技術文書でよく出る単語と、長文で出会った単語を、カードをめくって覚えます。</p>
      <VocabularySummaryPanel firstCard={vocabularySession?.cards[0]} summary={summary} />
    </main>
  )
}

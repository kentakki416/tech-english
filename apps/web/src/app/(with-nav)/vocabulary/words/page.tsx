import type { Metadata } from "next"
import Link from "next/link"

import { VocabularyWordList } from "@/components/features/vocabulary/VocabularyWordList"
import { VocabularyWordSearchForm } from "@/components/features/vocabulary/VocabularyWordSearchForm"
import { VocabularyWordStatusTabs } from "@/components/features/vocabulary/VocabularyWordStatusTabs"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import {
  buildVocabularyWordListPath,
  countVocabularyWordsByStatus,
  parseVocabularyWordSearchQuery,
  parseVocabularyWordStatus,
  pickDefaultVocabularyWordStatus,
  type VocabularyWordStatus,
} from "@/features/vocabulary/vocabulary-word-list"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "単語の一覧",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * 単語帳のトップの数と、区分（searchQuery があればその文字で始まる見出し語）の 1 ページ目を取る。
 * 区分の指定があれば 2 つを同時に取り、無ければ数から開く区分を選んでから 1 ページ目を取る
 */
const fetchWordListPage = async (requestedStatus: VocabularyWordStatus | null, searchQuery: string | null) => {
  const summaryPromise = vocabularyApi.getSummary()
  const status = requestedStatus ?? pickDefaultVocabularyWordStatus(countVocabularyWordsByStatus(await summaryPromise))
  const [summary, firstPage] = await Promise.all([summaryPromise, vocabularyApi.getWords({ q: searchQuery ?? undefined, status })])
  return { firstPage, status, summary }
}

/**
 * 単語の一覧の画面。URL のクエリの区分（これから・復習中・定着した単語）と探す文字（q）の 1 ページ目を取得し、
 * 単語帳へのパンくず・見出し・単語を探す欄・語数の付いた区分のタブ・単語の一覧を表示する
 */
export default async function VocabularyWordsPage({ searchParams }: Props) {
  const params = await searchParams
  const requestedStatus = parseVocabularyWordStatus(params.status)
  const searchQuery = parseVocabularyWordSearchQuery(params.q)
  const { firstPage, status, summary } = await fetchWordListPage(requestedStatus, searchQuery).catch(redirectIfSessionRejected)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <nav aria-label="パンくず" className="text-sm text-fg-muted">
        <Link className={`rounded-sm hover:text-fg hover:underline ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`} href="/vocabulary">単語帳</Link>
        <span aria-hidden className="mx-2">›</span>
        <span aria-current="page">単語の一覧</span>
      </nav>
      <h1 className="mt-3 text-xl font-semibold text-fg">単語の一覧</h1>
      <p className="mt-1 text-sm text-fg-muted">単語を押すと、意味と出会った 1 文が出ます。</p>
      <VocabularyWordSearchForm searchQuery={searchQuery} status={status} />
      <VocabularyWordStatusTabs counts={countVocabularyWordsByStatus(summary)} current={status} searchQuery={searchQuery} />
      <VocabularyWordList key={buildVocabularyWordListPath(status, searchQuery)} initialPage={firstPage} searchQuery={searchQuery} status={status} />
    </main>
  )
}

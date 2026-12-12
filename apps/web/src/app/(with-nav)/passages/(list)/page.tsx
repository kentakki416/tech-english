import type { Metadata } from "next"

import { PassageFilters } from "@/components/features/passage/PassageFilters"
import { PassageList } from "@/components/features/passage/PassageList"
import { Button, ButtonLink } from "@/components/ui/Button"
import { buildPassageSearchParams, buildRandomPassagePath, parsePassageSearchParams } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "問題",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * 問題一覧の頁。URL のクエリの絞り込みで 1 ページ目の問題と、同じ絞り込みのおすすめの 1 問を取得し、見出し・ランダムに 1 問解くボタン（問題が 0 なら押せない）・
 * 絞り込み・件数・問題の一覧を表示する。絞り込みは URL のクエリで持ち、変わるたびに 1 ページ目を取り直す
 */
export default async function PassagesPage({ searchParams }: Props) {
  const filter = parsePassageSearchParams(await searchParams)
  /**
   * おすすめの 1 問を選べなければ、ボタンは押したときに選ぶ頁へ送る（一覧は出す）
   */
  const [firstPage, recommendedPassage] = await Promise.all([
    passageApi.getList(filter),
    passageApi.getRandom(filter).catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-fg">問題</h1>
          <p className="mt-1 text-sm text-fg-muted">GitHub と公式ドキュメントの英文から作った長文読解の問題です。</p>
        </div>
        {firstPage.total_count === 0 ? (
          <Button disabled>ランダムに 1 問解く</Button>
        ) : (
          <ButtonLink href={recommendedPassage ? `/passages/${recommendedPassage.id}` : buildRandomPassagePath(filter)}>ランダムに 1 問解く</ButtonLink>
        )}
      </div>
      <PassageFilters filter={filter} tags={firstPage.tags}>
        <p className="mt-4 text-xs text-fg-muted tabular-nums">{firstPage.total_count} 問</p>
        <PassageList key={buildPassageSearchParams(filter).toString()} initialPage={firstPage} query={filter} />
      </PassageFilters>
    </main>
  )
}

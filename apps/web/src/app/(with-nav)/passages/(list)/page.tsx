import type { Metadata } from "next"

import { AdSlot } from "@/components/features/ad/AdSlot"
import { PassageFilters } from "@/components/features/passage/PassageFilters"
import { PassageList } from "@/components/features/passage/PassageList"
import { RememberPassageListCondition } from "@/components/features/passage/RememberPassageListCondition"
import { ButtonLink } from "@/components/ui/Button"
import { buildPassageSearchParams, parsePassageSearchParams } from "@/features/passage/passage-query"
import { buildPassageRecommendation } from "@/features/passage/passage-recommendation"
import { passageApi } from "@/features/passage/passage.api"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "読解",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * 読解の一覧の頁。URL のクエリの絞り込みと並べ替えで 1 ページ目の問題と、同じ絞り込みのおすすめの 1 問を取得し、見出し・おすすめの 1 問の副のボタン・
 * 絞り込み・件数・並べ替え・問題の一覧を表示する。条件は URL のクエリで持ち、変わるたびに 1 ページ目を取り直す
 */
export default async function PassagesPage({ searchParams }: Props) {
  const condition = parsePassageSearchParams(await searchParams)
  /**
   * おすすめの 1 問を選べなくても一覧は出す
   */
  const [firstPage, recommendedPassage] = await Promise.all([
    passageApi.getList(condition),
    passageApi.getRandom(condition).catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)
  /**
   * 選べず一覧も空なら、絞り込みに合う問題が無いので出さない（一覧に問題があるのに選べなかったのは取得の失敗なので出す）
   */
  const recommendation = recommendedPassage === null && firstPage.total_count === 0 ? null : buildPassageRecommendation(recommendedPassage, condition)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-fg">読解</h1>
          <p className="mt-1 text-sm text-fg-muted">GitHub と公式ドキュメントの英文から作った長文読解の問題です。</p>
        </div>
        {/**
          * 一覧の主役は行（読みたい記事を自分で選ぶ）なので、迷ったときのための副のボタンにする
          */}
        {recommendation && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {recommendation.note && <p className="text-sm text-fg-muted">{recommendation.note}</p>}
            <ButtonLink href={recommendation.href} variant="secondary">{recommendation.label}</ButtonLink>
          </div>
        )}
      </div>
      <PassageFilters condition={condition} tags={firstPage.tags} totalCount={firstPage.total_count}>
        <PassageList
          key={buildPassageSearchParams(condition).toString()}
          condition={condition}
          initialPage={firstPage}
          inlineAd={<AdSlot placement="list_inline" />}
        />
      </PassageFilters>
      <RememberPassageListCondition condition={condition} />
    </main>
  )
}

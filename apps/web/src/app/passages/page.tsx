import type { Metadata } from "next"

import { PassageFilters } from "@/components/features/passage/PassageFilters"
import { PassageList } from "@/components/features/passage/PassageList"
import { AppHeader } from "@/components/ui/AppHeader"
import { Button, ButtonLink } from "@/components/ui/Button"
import { buildPassageSearchParams, buildRandomPassagePath, parsePassageSearchParams } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "問題",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * 絞り込みは URL のクエリで持ち、変わるたびにこの Server Component が 1 ページ目を取り直す
 */
export default async function PassagesPage({ searchParams }: Props) {
  const filter = parsePassageSearchParams(await searchParams)
  const page = await passageApi.getList(filter).catch(redirectIfSessionRejected)

  return (
    <>
      <AppHeader current="passages" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-fg">問題</h1>
            <p className="mt-1 text-sm text-fg-muted">GitHub と公式ドキュメントの英文から作った長文読解の問題です。</p>
          </div>
          {page.total_count === 0 ? (
            <Button disabled>ランダムに 1 問解く</Button>
          ) : (
            <ButtonLink href={buildRandomPassagePath(filter)}>ランダムに 1 問解く</ButtonLink>
          )}
        </div>
        <PassageFilters filter={filter} tags={page.tags}>
          <p className="mt-4 text-xs text-fg-muted tabular-nums">{page.total_count} 問</p>
          <PassageList key={buildPassageSearchParams(filter).toString()} initialPage={page} query={filter} />
        </PassageFilters>
      </main>
    </>
  )
}

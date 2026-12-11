import { redirect } from "next/navigation"

import { buildPassageListPath, parsePassageSearchParams } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { ApiClientError } from "@/libs/api-client"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * URL のクエリの絞り込みに合う問題を api に 1 つ選ばせ、その開始確認の頁へ移す。合う問題が無ければ、同じ絞り込みの問題一覧へ移す。
 * GET 相当で、リンクや通知の URL から開くので Server Action にしない
 */
export default async function RandomPassagePage({ searchParams }: Props) {
  const filter = parsePassageSearchParams(await searchParams)
  const randomPassageId = await passageApi
    .getRandom(filter)
    .then(result => result.id)
    .catch(async (error: unknown) => {
      if (error instanceof ApiClientError && error.status === 404) return null
      return redirectIfSessionRejected(error)
    })
  /**
   * redirect は例外で実現されるので try / catch（.catch）の外で呼ぶ
   */
  redirect(randomPassageId === null ? buildPassageListPath(filter) : `/passages/${randomPassageId}`)
}

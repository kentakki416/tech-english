import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { ClearAttemptProgress } from "@/components/features/attempt/ClearAttemptProgress"
import { ResultScreen } from "@/components/features/attempt/ResultScreen"
import { isJustSubmittedResult } from "@/features/attempt/attempt-result-href"
import { buildExpiredResultRedirectHref } from "@/features/attempt/attempt-retry"
import { attemptApi } from "@/features/attempt/attempt.api"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { ApiClientError } from "@/libs/api-client"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string | string[] }>
}

/**
 * 不正な id と API の 404（他人の挑戦・存在しない）は null。
 * cache で包み、generateMetadata とページで 1 回の取得にする
 */
const loadAttempt = cache(async (rawId: string): Promise<GetAttemptResponse | null> => {
  const parsed = getAttemptPathParamSchema.safeParse({ id: rawId })
  if (!parsed.success) return null
  try {
    return await attemptApi.getDetail(parsed.data.id)
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: await resolveLoadedPageTitle(loadAttempt((await params).id), {
      buildTitle: (attempt) => `結果：${attempt.passage.title}`,
      notFoundTitle: "挑戦が見つかりません",
    }),
  }
}

export default async function AttemptResultPage({ params, searchParams }: Props) {
  const [{ id }, { from }] = await Promise.all([params, searchParams])
  /**
   * 統計は累計を出すためだけに取る。取れなくても結果は出す（累計を出さないだけ）
   */
  const [attempt, stats] = await Promise.all([
    loadAttempt(id),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "submitted":
    return (
      <>
        <ResultScreen isJustSubmitted={isJustSubmittedResult(from)} result={attempt} xpTotal={stats?.xp.total ?? null} />
        <ClearAttemptProgress attemptId={attempt.id} />
      </>
    )
  case "in_progress":
    redirect(`/attempts/${attempt.id}`)
  case "expired":
    redirect(buildExpiredResultRedirectHref(attempt))
  }
}

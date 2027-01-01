import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { AdSlot } from "@/components/features/ad/AdSlot"
import { ClearAttemptProgress } from "@/components/features/attempt/ClearAttemptProgress"
import { ResultScreen } from "@/components/features/attempt/ResultScreen"
import { isJustSubmittedResult } from "@/features/attempt/attempt-result-href"
import { buildExpiredResultRedirectHref } from "@/features/attempt/attempt-retry"
import { attemptApi } from "@/features/attempt/attempt.api"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUserPlan } from "@/features/plan/get-user-plan"
import { pickReadAloudEntitlements } from "@/features/read-aloud/read-aloud-entitlements"
import { ApiClientError } from "@/libs/api-client"
import { removeInlineCodeMarks } from "@/libs/inline-code"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ from?: string | string[] }>
}

/**
 * 挑戦（rawId）を api から取得する。不正な id と api の 404（他人の挑戦・存在しない）は null。cache で包み、同じリクエストの中では 1 回だけ取得する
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

/**
 * 結果画面の題名（「結果：{問題の題}」）を決める。挑戦が無ければ「挑戦が見つかりません」、読み込めなければ読み込めなかったことを題名にする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: await resolveLoadedPageTitle(loadAttempt((await params).id), {
      buildTitle: (attempt) => `結果：${removeInlineCodeMarks(attempt.passage.title)}`,
      notFoundTitle: "挑戦が見つかりません",
    }),
  }
}

/**
 * 挑戦の結果の画面。提出済みなら結果（XP の累計を含む）を表示して、端末の途中経過を消す。解答中なら解答画面へ、
 * 期限切れなら問題の画面か期限切れの知らせへ移す
 */
export default async function AttemptResultPage({ params, searchParams }: Props) {
  const [{ id }, { from }] = await Promise.all([params, searchParams])
  // 統計は累計を出すためだけに、プランは読み上げの Pro だけの使い方を出すかを決めるためだけに取る。取れなくても結果は出す（累計を出さない・読み上げは全文の等速だけ）
  const [attempt, userStats, userPlan] = await Promise.all([
    loadAttempt(id),
    getUserStats().catch(() => null),
    getUserPlan().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "submitted":
    return (
      <>
        <ResultScreen
          footerAd={<AdSlot placement="result_footer" />}
          isJustSubmitted={isJustSubmittedResult(from)}
          readAloudEntitlements={pickReadAloudEntitlements(userPlan?.entitlements ?? null)}
          result={attempt}
          xpTotal={userStats?.xp.total ?? null}
        />
        {/* 提出に失敗したときに回答を失わないよう、端末の途中経過は提出が済んだ後のこの画面で消す */}
        <ClearAttemptProgress attemptId={attempt.id} />
      </>
    )
  case "in_progress":
    redirect(`/attempts/${attempt.id}`)
  case "expired":
    redirect(buildExpiredResultRedirectHref(attempt))
  }
}

import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { ClearAttemptProgress } from "@/components/features/attempt/ClearAttemptProgress"
import { ExpiredAttemptNotice } from "@/components/features/attempt/ExpiredAttemptNotice"
import { SolvingScreen } from "@/components/features/attempt/SolvingScreen"
import { AppShell } from "@/components/features/navigation/AppShell"
import { attemptApi } from "@/features/attempt/attempt.api"
import { planApi } from "@/features/plan/plan.api"
import { pickReadAloudEntitlements } from "@/features/read-aloud/read-aloud-entitlements"
import { ApiClientError } from "@/libs/api-client"
import { removeInlineCodeMarks } from "@/libs/inline-code"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

import { submitAttemptAction } from "./actions"

type Props = {
  params: Promise<{ id: string }>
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
 * 解答画面の題名（問題の題）を決める。挑戦が無ければ「挑戦が見つかりません」、読み込めなければ読み込めなかったことを題名にする
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return {
    title: await resolveLoadedPageTitle(loadAttempt((await params).id), {
      buildTitle: (attempt) => removeInlineCodeMarks(attempt.passage.title),
      notFoundTitle: "挑戦が見つかりません",
    }),
  }
}

/**
 * 挑戦の画面。解答中なら解答画面（提出で submitAttemptAction）を表示し、提出済みなら結果画面へ移す。
 * 期限切れなら端末の途中経過を消し、期限切れの知らせと次の行き先をナビの中に表示する
 */
export default async function AttemptPage({ params }: Props) {
  const { id } = await params
  // プランは読み上げの Pro だけの使い方を出すかを決めるためだけに取る。取れなくても解答は始められる（読み上げは全文の等速だけ）
  const [attempt, userPlan] = await Promise.all([
    loadAttempt(id),
    planApi.get().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "in_progress":
    return (
      <SolvingScreen
        attempt={attempt}
        readAloudEntitlements={pickReadAloudEntitlements(userPlan?.entitlements ?? null)}
        submitAction={submitAttemptAction.bind(null, attempt.id)}
      />
    )
  case "submitted":
    redirect(`/attempts/${attempt.id}/result`)
  case "expired":
    return (
      <AppShell>
        {/* もう提出できないので端末の途中経過を消す */}
        <ClearAttemptProgress attemptId={attempt.id} />
        <ExpiredAttemptNotice attempt={attempt} />
      </AppShell>
    )
  }
}

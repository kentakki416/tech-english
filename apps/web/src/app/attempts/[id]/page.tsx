import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { ClearAttemptProgress } from "@/components/features/attempt/ClearAttemptProgress"
import { ExpiredAttemptNotice } from "@/components/features/attempt/ExpiredAttemptNotice"
import { SolvingScreen } from "@/components/features/attempt/SolvingScreen"
import { AppShell } from "@/components/features/navigation/AppShell"
import { attemptApi } from "@/features/attempt/attempt.api"
import { ApiClientError } from "@/libs/api-client"
import { resolveLoadedPageTitle } from "@/libs/page-title"
import { redirectIfSessionRejected } from "@/libs/session"

import { submitAttemptAction } from "./actions"

type Props = {
  params: Promise<{ id: string }>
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
      buildTitle: (attempt) => attempt.passage.title,
      notFoundTitle: "挑戦が見つかりません",
    }),
  }
}

export default async function AttemptPage({ params }: Props) {
  const attempt = await loadAttempt((await params).id).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "in_progress":
    return <SolvingScreen attempt={attempt} submitAction={submitAttemptAction.bind(null, attempt.id)} />
  case "submitted":
    redirect(`/attempts/${attempt.id}/result`)
  case "expired":
    return (
      <AppShell>
        {/**
          * もう提出できないので端末の途中経過を消す
          */}
        <ClearAttemptProgress attemptId={attempt.id} />
        <ExpiredAttemptNotice attempt={attempt} />
      </AppShell>
    )
  }
}

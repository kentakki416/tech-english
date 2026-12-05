import "server-only"

import { unstable_rethrow } from "next/navigation"
import { cache } from "react"

import type { GetGrammarProgressResponse, GetGrammarSectionProgressResponse } from "@repo/api-schema"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"
import { ApiClientError } from "@/libs/api-client"
import { getAccessToken } from "@/libs/auth"
import { redirectIfSessionRejected } from "@/libs/session"

import { grammarProgressApi } from "./grammar-progress.api"

export type SectionLearnerState =
  | {
    learnerId: number
    progress: GetGrammarProgressResponse
    sectionProgress: GetGrammarSectionProgressResponse
    status: "signed_in"
    timeZone: string
    /**
     * 統計を取れなかったときは null（完了の区画の XP の累計を出さない）
     */
    xpTotal: number | null
  }
  | { status: "signed_out" }
  | { status: "unavailable" }

/**
 * 1 回の表示の中で何度呼んでも、api には 1 回だけ取りに行く。
 * 期限内の token を api が拒んだ 401 だけはログイン画面へ移し、ほかの失敗（期限の近い token の 401 を含む）は unavailable にして、本文を読めるままにする
 */
export const loadSectionLearnerState = cache(async (sectionKey: string): Promise<SectionLearnerState> => {
  if ((await getAccessToken()) === null) return { status: "signed_out" }
  try {
    const [user, progress, sectionProgress, stats] = await Promise.all([
      getUser(),
      grammarProgressApi.get(),
      grammarProgressApi.getSection(sectionKey),
      getUserStats().catch(() => null),
    ])
    return { learnerId: user.id, progress, sectionProgress, status: "signed_in", timeZone: user.timezone, xpTotal: stats?.xp.total ?? null }
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiClientError && error.status === 401) await redirectIfSessionRejected(error).catch(unstable_rethrow)
    return { status: "unavailable" }
  }
})

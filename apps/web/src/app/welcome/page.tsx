import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { WelcomeSetup } from "@/components/features/welcome/WelcomeSetup"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { redirectIfSessionRejected } from "@/libs/session"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

import { saveWelcomeScheduleAction, skipWelcomeAction } from "./actions"

export const metadata: Metadata = {
  title: "はじめの設定",
}

type Props = {
  searchParams: Promise<{ [REDIRECT_PARAM]?: string | string[] }>
}

/**
 * 初回の設定の頁。学ぶ曜日と 1 日の分数を 2 つの画面で選ばせ（保存で saveWelcomeScheduleAction、飛ばすと skipWelcomeAction）、
 * ログインの前の画面（redirect クエリの同じオリジンのパス。無ければホーム）へ進める
 */
export default async function WelcomePage({ searchParams }: Props) {
  const [{ goal }, { [REDIRECT_PARAM]: redirectQuery }] = await Promise.all([learningRecordApi.getGoal().catch(redirectIfSessionRejected), searchParams])
  const redirectPath = resolveSafeRedirectPath(redirectQuery)
  /**
   * 初回の設定を済ませた人が戻るや URL で開き直しても、もう一度は出さない
   */
  if (goal !== null) redirect(redirectPath ?? "/")

  return <WelcomeSetup saveAction={saveWelcomeScheduleAction.bind(null, redirectPath)} skipAction={skipWelcomeAction.bind(null, redirectPath)} />
}

import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { WelcomeSetup } from "@/components/features/welcome/WelcomeSetup"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { redirectIfSessionRejected } from "@/libs/session"

import { saveWelcomeScheduleAction, skipWelcomeAction } from "./actions"

export const metadata: Metadata = {
  title: "はじめの設定",
}

/**
 * 初回の設定の頁。学ぶ曜日と 1 日の分数を 2 つの画面で選ばせ（保存で saveWelcomeScheduleAction、飛ばすと skipWelcomeAction）、ホームへ進める
 */
export default async function WelcomePage() {
  const { goal } = await learningRecordApi.getGoal().catch(redirectIfSessionRejected)
  /**
   * 初回の設定を済ませた人が戻るや URL で開き直しても、もう一度は出さない
   */
  if (goal !== null) redirect("/")

  return <WelcomeSetup saveAction={saveWelcomeScheduleAction} skipAction={skipWelcomeAction} />
}

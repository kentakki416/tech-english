import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"

import { getAdminUserPathParamSchema } from "@repo/api-schema"

import { UserAttemptList } from "@/components/features/user/UserAttemptList"
import { UserCalendar } from "@/components/features/user/UserCalendar"
import { UserGoalCard, UserStatCards, UserTypeAccuracyCard, UserVocabularyCard } from "@/components/features/user/UserLearningCards"
import { UserPlanCard } from "@/components/features/user/UserPlanCard"
import { UserProfileCard } from "@/components/features/user/UserProfileCard"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { USER_ATTEMPTS_PAGE_SIZE, userApi } from "@/features/user/user.api"

export const metadata: Metadata = {
  title: "ユーザーの詳細",
}

type Props = {
  params: Promise<{ id: string }>
}

/**
 * URL のパスの id をユーザーの ID の数値にする。正の整数でない id（`abc`・`0`・`1e3`・`0x10` など）と、DB の ID の上限を超える id は null
 */
const convertPathIdToUserId = (id: string): number | null => {
  if (!/^\d+$/.test(id)) return null
  const parsed = getAdminUserPathParamSchema.safeParse({ id })
  return parsed.success ? parsed.data.id : null
}

/**
 * ユーザーの詳細を表示する。基本の情報・プランと購読（プランの変更の履歴を含む）・学習のまとめ・学習カレンダー・設問の種類ごとの正答率・週の目標・単語帳と、
 * 学習履歴の最初の 10 件（「さらに読み込む」で続き）を出す。数字はユーザーのマイページと同じ。ユーザーが居なければ 404
 */
export default async function UserDetailPage({ params }: Props) {
  await connection()
  const userId = convertPathIdToUserId((await params).id)
  if (userId === null) notFound()
  const [detail, calendar, attempts] = await Promise.all([
    userApi.getDetail(userId),
    userApi.getCalendar(userId),
    userApi.getAttempts(userId, { limit: USER_ATTEMPTS_PAGE_SIZE }),
  ])
  if (!detail || !calendar || !attempts) notFound()

  return (
    <>
      <PageBreadcrumb pageTitle="ユーザーの詳細" />
      <div className="space-y-6">
        <Link className="inline-block text-theme-sm font-medium text-brand-500 hover:text-brand-600" href="/users">← ユーザー一覧に戻る</Link>
        <UserProfileCard user={detail.user} />
        <UserPlanCard plan={detail.plan} planChanges={detail.plan_changes} />
        <UserStatCards stats={detail.stats} />
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          <div className="col-span-12 space-y-4 md:space-y-6 xl:col-span-8">
            <UserCalendar calendar={calendar} />
            <UserTypeAccuracyCard typeAccuracy={detail.stats.type_accuracy} />
          </div>
          <div className="col-span-12 space-y-4 md:space-y-6 xl:col-span-4">
            <UserGoalCard goal={detail.stats.goal} />
            <UserVocabularyCard vocabulary={detail.vocabulary} />
          </div>
        </div>
        <UserAttemptList initialPage={attempts} timeZone={detail.user.timezone} userId={userId} />
      </div>
    </>
  )
}

import type { Metadata } from "next"

import { DetailedAnalytics } from "@/components/features/learning-record/DetailedAnalytics"
import { FirstStepGuide } from "@/components/features/learning-record/FirstStepGuide"
import { GoalPanel } from "@/components/features/learning-record/GoalPanel"
import { PathForecastPanel } from "@/components/features/learning-record/PathForecastPanel"
import { PrimaryActions } from "@/components/features/learning-record/PrimaryActions"
import { RecentAttempts } from "@/components/features/learning-record/RecentAttempts"
import { SkillMastery } from "@/components/features/learning-record/SkillMastery"
import { StreakPanel } from "@/components/features/learning-record/StreakPanel"
import { StudyCalendar } from "@/components/features/learning-record/StudyCalendar"
import { StudyPlanPrompt } from "@/components/features/learning-record/StudyPlanPrompt"
import { WeeklyPlanChart } from "@/components/features/learning-record/WeeklyPlanChart"
import { XpTrendChart } from "@/components/features/learning-record/XpTrendChart"
import { UserAvatar } from "@/components/ui/UserAvatar"
import { summarizeWeeklyGoal } from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { resolveStudyPlanSetupHref } from "@/features/learning-record/weekly-plan"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { buildPassageRecommendation } from "@/features/passage/passage-recommendation"
import { passageApi } from "@/features/passage/passage.api"
import { getUser } from "@/features/user/get-user"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "進捗",
}

/**
 * 進捗の頁。アバターと名前、今週の予定と実績（予定が無ければ予定を決めるカード）、学習パスの見通し（予定を決めるカードを出していて見通しも無ければ出さない）、学習カレンダー、XP の推移、
 * 読解・単語・文法・学習パスの到達度とこれまでの学習時間、詳しい分析（問題の種類別・技術タグ別の正答率、読む速さの推移、間違えたままの設問。Free は種類別の正答率の下をぼかした見本と Pro の案内）、
 * 連続学習日数・目標・最近の挑戦のパネルを表示する。まだ 1 問も提出していなければ、最初の一歩の案内を出し、詳しい分析・最近の挑戦と主要ボタンは出さない
 */
export default async function ProgressPage() {
  /**
   * 削除済みユーザーの access token では userStats / calendar / learningProgress も 401 になる。getUser より先に返っても、ログイン画面へ移す
   */
  const [user, userStats, calendar, learningProgress, analytics, recommendedPassage] = await Promise.all([
    getUser(),
    getUserStats(),
    learningRecordApi.getCalendar(),
    learningRecordApi.getProgress(),
    /**
     * 詳しい分析は区画の 1 つなので、読めなくても頁は出し、区画にそのことを出す。区画を出すか（提出があるか）は統計を待たないと分からないが、
     * 待ってから取ると頁の表示が遅れるので、区画を出さない人の分も並べて取る
     */
    learningRecordApi.getAnalytics().catch(ignoreUnlessNavigation),
    passageApi.getRandom(EMPTY_PASSAGE_FILTER).catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)
  const isEmpty = userStats.totals.attempt_count === 0
  const recommendation = buildPassageRecommendation(recommendedPassage, EMPTY_PASSAGE_FILTER)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <UserAvatar avatarUrl={user.avatar_url} className="size-11 text-lg" name={user.name} size={44} />
          <h1 className="text-xl font-semibold text-fg">{user.name ?? "ユーザー"}</h1>
        </div>
        {!isEmpty && <PrimaryActions recommendation={recommendation} />}
      </div>

      {isEmpty && <FirstStepGuide recommendation={recommendation} />}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-10">
          {userStats.weekly_plan ? (
            <WeeklyPlanChart plan={userStats.weekly_plan} today={userStats.today} weeklyGoal={summarizeWeeklyGoal(userStats.goal)} />
          ) : (
            <StudyPlanPrompt href={resolveStudyPlanSetupHref(userStats.goal)} />
          )}

          {/**
            * 予定を決めるカードが出ていて見通しも無いときは、見通しの空の案内がカードと同じことを繰り返すので出さない
            */}
          {(userStats.weekly_plan !== null || learningProgress.forecast !== null) && (
            <PathForecastPanel forecast={learningProgress.forecast} today={learningProgress.today} />
          )}

          <section>
            <StudyCalendar hasStudyPlan={userStats.weekly_plan !== null} initialCalendar={calendar} />
          </section>

          <XpTrendChart thisWeekXp={userStats.xp.this_week} totalXp={userStats.xp.total} weeks={learningProgress.xp_weeks} />

          <SkillMastery
            mastery={learningProgress.mastery}
            readingAttemptCount={userStats.totals.attempt_count}
            readingNoAssistAccuracyPercent={userStats.no_assist.accuracy_percent}
            totalStudySeconds={userStats.totals.study_seconds}
          />

          {!isEmpty && (
            <div className="border-t border-line pt-8">
              <DetailedAnalytics analytics={analytics} typeAccuracy={userStats.type_accuracy} weakestQuestionType={userStats.weakest_question_type} />
            </div>
          )}
        </div>

        {/**
          * 1024px 未満ではパネルを先に並べる（続ける動機になる連続日数と目標を先に見せる）
          */}
        <aside className="order-first divide-y divide-line self-start rounded-xl border border-line bg-surface lg:order-none">
          <StreakPanel isEmpty={isEmpty} streak={userStats.streak} />
          {/**
            * 目標のパネルが空なのは週の目標が無い、つまり予定が無いときで、予定を決めるカードが出ている。予定と目標を決める導線はカードの 1 つにそろえ、パネルにはリンクを出さない
            */}
          <GoalPanel goal={userStats.goal} />
          {!isEmpty && <RecentAttempts attempts={userStats.recent_attempts} />}
        </aside>
      </div>
    </main>
  )
}

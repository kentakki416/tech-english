import type { Metadata } from "next"

import { DetailedAnalytics } from "@/components/features/learning-record/DetailedAnalytics"
import { FirstStepGuide } from "@/components/features/learning-record/FirstStepGuide"
import { GoalPanel } from "@/components/features/learning-record/GoalPanel"
import { PathForecastPanel } from "@/components/features/learning-record/PathForecastPanel"
import { RecentAttempts } from "@/components/features/learning-record/RecentAttempts"
import { SkillMastery } from "@/components/features/learning-record/SkillMastery"
import { StreakPanel } from "@/components/features/learning-record/StreakPanel"
import { StudyCalendar } from "@/components/features/learning-record/StudyCalendar"
import { StudyPlanPrompt } from "@/components/features/learning-record/StudyPlanPrompt"
import { WeeklyPlanChart } from "@/components/features/learning-record/WeeklyPlanChart"
import { XpTrendChart } from "@/components/features/learning-record/XpTrendChart"
import { MilestoneBadgeShelf } from "@/components/features/streak/MilestoneBadgeShelf"
import { summarizeWeeklyGoal } from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import { resolveProgressVisibility } from "@/features/learning-record/progress-visibility"
import { resolveStudyPlanSetupHref } from "@/features/learning-record/weekly-plan"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "進捗",
}

/**
 * 進捗の頁。今週の予定と実績（予定が無ければ予定を決めるカード）、学習パスの見通し（予定を決めるカードを出していて見通しも無ければ出さない）、学習カレンダー、XP の推移、
 * 読解・単語・文法・学習パスの到達度とこれまでの学習時間、詳しい分析（問題の種類別・技術タグ別の正答率、読む速さの推移、間違えたままの設問。Free は種類別の正答率の下をぼかした見本と Pro の案内）、
 * 連続学習日数・節目のバッジの棚・目標・最近の挑戦のパネルを表示する。まだ何も学んでいなければ最初の一歩の案内を出して連続学習日数を出さず、読解を提出していなければ詳しい分析・最近の挑戦を出さない
 */
export default async function ProgressPage() {
  const [userStats, calendar, learningProgress, analytics] = await Promise.all([
    getUserStats(),
    learningRecordApi.getCalendar(),
    learningRecordApi.getProgress(),
    /**
     * 詳しい分析は区画の 1 つなので、読めなくても頁は出し、区画にそのことを出す。区画を出すか（提出があるか）は統計を待たないと分からないが、
     * 待ってから取ると頁の表示が遅れるので、区画を出さない人の分も並べて取る
     */
    learningRecordApi.getAnalytics().catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)
  const visibility = resolveProgressVisibility(userStats)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">進捗</h1>

      {visibility.isFirstTime && <FirstStepGuide />}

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

          {visibility.hasReadingRecord && (
            <div className="border-t border-line pt-8">
              <DetailedAnalytics analytics={analytics} typeAccuracy={userStats.type_accuracy} weakestQuestionType={userStats.weakest_question_type} />
            </div>
          )}
        </div>

        {/**
          * 1024px 未満ではパネルを先に並べる（続ける動機になる連続日数と目標を先に見せる）
          */}
        <aside className="order-first divide-y divide-line self-start rounded-xl border border-line bg-surface lg:order-none">
          <StreakPanel isEmpty={visibility.isFirstTime} streak={userStats.streak} />
          {/**
            * まだ学んでいない人にも、最初の節目までの日数を見せるので出す
            */}
          <MilestoneBadgeShelf milestones={userStats.streak.milestones} />
          {/**
            * 目標のパネルが空なのは週の目標が無い、つまり予定が無いときで、予定を決めるカードが出ている。予定と目標を決める導線はカードの 1 つにそろえ、パネルにはリンクを出さない
            */}
          <GoalPanel goal={userStats.goal} />
          {visibility.hasReadingRecord && <RecentAttempts attempts={userStats.recent_attempts} />}
        </aside>
      </div>
    </main>
  )
}

import type { Metadata } from "next"

import { ResumeAttemptNotice } from "@/components/features/home/ResumeAttemptNotice"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import { hasStudiedToday } from "@/components/features/navigation/streak-status"
import { PathBoard } from "@/components/features/path/PathBoard"
import { PathBoardEmpty } from "@/components/features/path/PathBoardEmpty"
import { PathBoardUnavailable } from "@/components/features/path/PathBoardUnavailable"
import { StreakRescueNotice } from "@/components/features/streak/StreakRescueNotice"
import { attemptApi } from "@/features/attempt/attempt.api"
import { grammarContentApi } from "@/features/grammar/grammar-content.api"
import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { findGrammarRetakeTestAfterAllChapters, type GrammarRetakeTest } from "@/features/grammar/grammar-toc"
import {
  describeResumableAttempt,
  determineHomeState,
  findResumableAttempt,
  getHourInTimeZone,
  resolveHomePathStatus,
  resolveHomePrimaryAction,
  shouldLumiSleep,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { countCompletedTiles, findCurrentTile } from "@/features/path/path-labels"
import { pathApi } from "@/features/path/path.api"
import { buildRescueNoticeMessage, findRecentRescuedDates } from "@/features/streak/streak-rescue"
import { getUser } from "@/features/user/get-user"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ignoreUnlessNavigation, redirectIfSessionRejected } from "@/libs/session"

import { acknowledgePathCelebrationsAction } from "./actions"

export const metadata: Metadata = {
  title: "ホーム",
}

const loadGrammarRetakeTest = async (): Promise<GrammarRetakeTest | null> => {
  const [catalog, progress] = await Promise.all([grammarContentApi.getCatalog(), grammarProgressApi.get()])
  return findGrammarRetakeTestAfterAllChapters(catalog, progress)
}

export default async function HomePage() {
  /**
   * 統計は状態の判定と連続学習日数に要るので、失敗はページのエラーにする。単語帳・挑戦中・パスの取得は、失敗してもその部分を出さないか、
   * ボードの場所に読み込めなかったことを出すだけにする。ユーザーは夜のルミの姿勢を決めるタイムゾーンにだけ使うので、取れなければルミを `idle` にする
   */
  const [stats, vocabularySummary, inProgress, path, user] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    attemptApi.getInProgressList().catch(() => null),
    pathApi.get().catch(() => null),
    getUser().catch(ignoreUnlessNavigation),
  ]).catch(redirectIfSessionRejected)

  /**
   * ナビの明かりの点と同じ判定を使い、ナビとパネルで「今日学習したか」が食い違わないようにする
   */
  const isTodayStudied = hasStudiedToday(stats.streak)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const pathStatus = resolveHomePathStatus(path)
  /**
   * 受け直しを出すのは全部の章を終えたときだけなので、そのときだけ読む（ほかの状態のホームの読み込みを増やさない）。
   * パスが全部完了でも、番号の抜けた章や終えた章に後から足した節で一覧に続きが残ることがあるので、受け直すかは一覧と同じ決め方にし、
   * ボードと一覧で次の一手を食い違わせない。読めなければ、全部の章を終えたときの読解の案内のままにする
   */
  const retakeTest = pathStatus === "completed" ? await loadGrammarRetakeTest().catch(() => null) : null
  const state = determineHomeState({
    hasStarted: path ? countCompletedTiles(path.units) > 0 : stats.totals.attempt_count > 0,
    hasStudiedToday: isTodayStudied,
    vocabularyDueCount,
  })
  const primaryAction = resolveHomePrimaryAction({
    currentTile: path ? findCurrentTile(path.units, path.current_tile_key) : null,
    pathStatus,
    retakeTest,
    state,
  })
  const resumable = inProgress ? findResumableAttempt(inProgress) : null
  const resumeNotice = resumable ? describeResumableAttempt(resumable) : null
  const cardFooter = resumeNotice && <ResumeAttemptNotice notice={resumeNotice} variant="card-footer" />
  const rescues = { available: stats.streak.rescues_available, max: stats.streak.rescues_max }
  /**
   * どの活動で救済が効いても stats に出る（文法の確認問題だけの日は活動の報酬に救済が出ない）ので、知らせは stats から決める
   */
  const rescuedDates = findRecentRescuedDates(stats.streak)
  const lumiPose = user && shouldLumiSleep({ hasStudiedToday: isTodayStudied, hour: getHourInTimeZone(new Date(), user.timezone) }) ? "sleepy" : "idle"

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="sr-only">ホーム</h1>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        {/**
          * 1024px 未満では今日の記録を畳んでボードの上に置く。主要ボタンはボードのカードにあり、開いたときに現在地へ送るので、ファーストビューから外れない
          */}
        <TodayPanel
          className="lg:col-start-2 lg:row-start-1"
          hasStudiedToday={isTodayStudied}
          rescues={rescues}
          resumeNotice={resumeNotice && <ResumeAttemptNotice notice={resumeNotice} variant="panel" />}
          streakDays={stats.streak.current}
          vocabularyDueCount={vocabularyDueCount}
          weeklyGoal={summarizeWeeklyGoal(stats.goal)}
        />
        {/**
          * 次の 1 マスのカードの置き場所（マスの横か下か）を、この列の幅で決める
          */}
        <div className="@container/board-column min-w-0 lg:col-start-1 lg:row-start-1">
          {path === null && <PathBoardUnavailable footer={cardFooter} primaryAction={primaryAction} />}
          {pathStatus === "empty" && <PathBoardEmpty footer={cardFooter} primaryAction={primaryAction} />}
          {path && path.units.length > 0 && (
            <PathBoard
              cardFooter={cardFooter}
              currentTileKey={path.current_tile_key}
              isCompleted={path.is_completed}
              lumiPose={lumiPose}
              pendingCelebrationTileKeys={path.pending_celebration_tile_keys}
              primaryAction={primaryAction}
              units={path.units}
              acknowledgeAction={acknowledgePathCelebrationsAction}
            />
          )}
        </div>
      </div>
      {/**
        * 知らせは下に張り付ける（sticky）ので、grid の外に置く。grid の中では自分の行の中でしか動けない
        */}
      {rescuedDates.length > 0 && (
        <StreakRescueNotice
          message={buildRescueNoticeMessage({ available: rescues.available, recentDays: stats.streak.recent_days, rescuedDates })}
          rescuedDate={rescuedDates.at(-1) ?? ""}
        />
      )}
    </main>
  )
}

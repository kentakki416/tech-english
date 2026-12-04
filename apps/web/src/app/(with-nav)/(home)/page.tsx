import type { Metadata } from "next"

import { BoardPlaceholder } from "@/components/features/home/BoardPlaceholder"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import { hasStudiedToday } from "@/components/features/navigation/streak-status"
import {
  determineHomeState,
  findResumableAttempt,
  resolveHomePrimaryAction,
  RESUMABLE_SCAN_LIMIT,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "ホーム",
}

export default async function HomePage() {
  /**
   * 統計は状態の判定と連続学習日数に要るので、失敗はページのエラーにする。単語帳と一覧は、失敗してもその行を出さないだけにする
   */
  const [stats, vocabularySummary, passagePage] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    passageApi.getList({ ...EMPTY_PASSAGE_FILTER, limit: RESUMABLE_SCAN_LIMIT }).catch(() => null),
  ]).catch(redirectIfSessionRejected)

  /**
   * ナビの明かりの点と同じ判定を使い、ナビとパネルで「今日学習したか」が食い違わないようにする
   */
  const isTodayStudied = hasStudiedToday(stats.streak)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const state = determineHomeState({ attemptCount: stats.totals.attempt_count, hasStudiedToday: isTodayStudied, vocabularyDueCount })
  const resumable = passagePage ? findResumableAttempt(passagePage.passages) : null

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      {/**
        * 見た目の一番上は状態の見出しにし、ページの名前は読み上げだけに出す
        */}
      <h1 className="sr-only">ホーム</h1>
      {/**
        * 375px で主要ボタンをファーストビューに入れるため、今日のパネルをボードの場所より先に置く
        */}
      <TodayPanel
        className="lg:col-start-2 lg:row-start-1"
        hasStudiedToday={isTodayStudied}
        primaryAction={resolveHomePrimaryAction({ resumable, state })}
        resumableTitle={resumable?.title ?? null}
        streakDays={stats.streak.current}
        vocabularyDueCount={vocabularyDueCount}
        weeklyGoal={summarizeWeeklyGoal(stats.goal)}
      />
      <BoardPlaceholder className="lg:col-start-1 lg:row-start-1" />
    </main>
  )
}

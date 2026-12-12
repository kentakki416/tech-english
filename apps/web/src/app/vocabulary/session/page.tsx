import type { Metadata } from "next"

import { VocabularySession } from "@/components/features/vocabulary/VocabularySession"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { buildVocabularyLimitNotices } from "@/features/vocabulary/vocabulary-limit"
import { hasReachedDailyNewWordLimit } from "@/features/vocabulary/vocabulary-session"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

import { reviewVocabularyCardAction } from "./actions"

export const metadata: Metadata = {
  title: "単語帳",
}

/**
 * 単語帳の 1 回分の頁。今日のカードを 1 枚ずつめくって答える画面（答えで reviewVocabularyCardAction）を表示する。
 * カードが無ければ、今日の分は終わったことと次の復習の日（新しい単語を 1 日の上限まで出し終えた日は、明日また出ること。Free の上限で止めた日は、上限の案内）を出す
 */
export default async function VocabularySessionPage() {
  /**
   * 統計は、ふりかえりの累計（1 回分の前の累計 + この回で得た XP）を出すためだけに取る。取れなくても 1 回分は始める
   */
  const [vocabularySession, userStats] = await Promise.all([
    vocabularyApi.getSession(),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  /**
   * カードが無ければ「今日の分は終わりました」を出す（次の復習の日を出すため summary も取る）
   */
  const summary = vocabularySession.cards.length === 0 ? await vocabularyApi.getSummary().catch(redirectIfSessionRejected) : null

  return (
    <VocabularySession
      /**
       * 描くたびに変えて、ふりかえりの「次の N 枚へ」の router.refresh() で VocabularySession を作り直す（前の回の state を持ち越さない）
       */
      key={crypto.randomUUID()}
      cards={vocabularySession.cards}
      initialXpTotal={userStats?.xp.total ?? null}
      isNewWordLimitReached={summary !== null && hasReachedDailyNewWordLimit(summary)}
      limitNotices={summary === null ? { cards: null, dailyReviews: null } : buildVocabularyLimitNotices(summary)}
      nextDueDate={summary?.next_due_date ?? null}
      reviewAction={reviewVocabularyCardAction}
      todayRemainingCount={vocabularySession.remaining_count}
    />
  )
}

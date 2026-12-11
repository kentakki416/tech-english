import type { AdminPassageStatsRowResponse } from "@repo/api-schema"

import type { AdminPassageStats, AttemptRates } from "../../../service/admin-stats-service"

/**
 * 解いた挑戦のうち、読み上げを聞いた・単語を引いた・本文を訳した・設問を訳したものの割合（0〜1。解いた挑戦が無ければ null）を API のレスポンスの形にする
 */
export const convertAssistRatesToResponse = (rates: AttemptRates["assistRates"]) => ({
  listened: rates.listened,
  looked_up: rates.lookedUp,
  translated: rates.translated,
  translated_question: rates.translatedQuestion,
})

/**
 * 問題ごとの成績（解いた人数と回数・正答率・時間を超えた割合・平均の解答時間・補助を使った割合）を API のレスポンスの形にする
 */
export const convertPassageStatsToResponse = (stats: AdminPassageStats): AdminPassageStatsRowResponse => ({
  id: stats.id,
  assist_rates: convertAssistRatesToResponse(stats.assistRates),
  average_elapsed_seconds: stats.averageElapsedSeconds,
  correct_rate: stats.correctRate,
  difficulty: stats.difficulty,
  overtime_rate: stats.overtimeRate,
  published_at: stats.publishedAt?.toISOString() ?? null,
  solved_attempts: stats.solvedAttempts,
  solved_users: stats.solvedUsers,
  source: stats.source,
  status: stats.status,
  time_limit_seconds: stats.timeLimitSeconds,
  title: stats.title,
})

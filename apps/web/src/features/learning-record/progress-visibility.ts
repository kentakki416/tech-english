import type { GetUserStatsResponse } from "@repo/api-schema"

export type ProgressVisibility = {
  /**
   * 提出した読解がある
   */
  hasReadingRecord: boolean
  /**
   * 読解・単語帳・文法のどれもまだ学んでいない
   */
  isFirstTime: boolean
}

/**
 * 進捗の画面で、初めての人の案内と読解の記録の区画を出すかを、統計の学習したことがあるかと読解の提出の数から決める
 */
export const resolveProgressVisibility = (stats: Pick<GetUserStatsResponse, "has_study_record" | "totals">): ProgressVisibility => ({
  hasReadingRecord: stats.totals.attempt_count > 0,
  isFirstTime: !stats.has_study_record,
})

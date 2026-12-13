import type { GetUserAnalyticsResponse } from "@repo/api-schema"

import { buildRetryHref } from "@/features/attempt/attempt-retry"
import { formatDayLabel } from "@/libs/format"

import { calculateTrendBarHeightPercent, formatTrendBarLabel } from "./learning-progress"

export type DetailedAnalytics = GetUserAnalyticsResponse

export type ReadingSpeedWeek = DetailedAnalytics["reading_speed_weeks"][number]

export type MissedQuestionItem = DetailedAnalytics["missed_questions"][number]

export type ReadingSpeedBar = {
  /**
   * 読み上げの文（`9月21日（月）からの週 112 WPM`。今週は `（今週）` を添え、記録の無い週は `記録なし`）
   */
  description: string
  heightPercent: number
  isThisWeek: boolean
  /**
   * 棒の下に添える文字。今週は `今週`、4 週おきに週の始まりの日（`9/21`）、ほかは null
   */
  label: string | null
  start: string
  wordsPerMinute: number | null
}

/**
 * 週ごとの読む速さ（古い順。最後が今週）を、読む速さの推移の棒にする。高さは一番速い週を 100% にし、記録の無い週は高さ 0
 */
export const buildReadingSpeedBars = (weeks: readonly ReadingSpeedWeek[]): ReadingSpeedBar[] => {
  const maxWordsPerMinute = Math.max(...weeks.map(week => week.words_per_minute ?? 0), 0)
  return weeks.map((week, index) => {
    const isThisWeek = index === weeks.length - 1
    return {
      description: `${formatDayLabel(week.start)}からの週${isThisWeek ? "（今週）" : ""} ${week.words_per_minute === null ? "記録なし" : `${week.words_per_minute} WPM`}`,
      heightPercent: calculateTrendBarHeightPercent(week.words_per_minute, maxWordsPerMinute),
      isThisWeek,
      label: formatTrendBarLabel({ index, start: week.start, weekCount: weeks.length }),
      start: week.start,
      wordsPerMinute: week.words_per_minute,
    }
  })
}

/**
 * 週ごとの読む速さに、1 週でも記録があるかを返す
 */
export const hasAnyReadingSpeed = (weeks: readonly ReadingSpeedWeek[]): boolean => weeks.some(week => week.words_per_minute !== null)

/**
 * 正答率が一番低いタグ（weakest_tag_id）を伝える文を返す。一番低いタグが無い・一覧に無ければ null
 */
export const describeWeakestTag = (analytics: Pick<DetailedAnalytics, "tag_accuracy" | "weakest_tag_id">): string | null => {
  const weakestTag = analytics.tag_accuracy.find(item => item.tag_id === analytics.weakest_tag_id)
  return weakestTag ? `${weakestTag.tag_name} の英文の正答率が一番低いです。` : null
}

/**
 * 間違えたままの設問の、結果の頁でその設問の解説を開くリンクの先を返す
 */
export const buildMissedQuestionHref = (item: Pick<MissedQuestionItem, "attempt_id" | "question_id">): string =>
  `/attempts/${item.attempt_id}/result#question-${item.question_id}`

/**
 * 間違えたままの設問の問題を、もう一度解く先（問題の頁）を返す。公開を終えた問題は新しく挑戦できないので null
 */
export const buildMissedQuestionRetryHref = (item: Pick<MissedQuestionItem, "is_passage_published" | "passage_id">): string | null =>
  buildRetryHref({ id: item.passage_id, is_published: item.is_passage_published })

/**
 * 間違えたままの設問の一覧の、出している数の説明を返す。全部を出していれば null、一部なら `新しい順に 10 問を出しています`
 */
export const describeShownMissedQuestions = ({ shownCount, totalCount }: { shownCount: number, totalCount: number }): string | null =>
  totalCount > shownCount ? `新しい順に ${shownCount} 問を出しています` : null

import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatDayLabel } from "@/libs/format"

type RecentDay = GetUserStatsResponse["streak"]["recent_days"][number]

/**
 * 救済は最大 2 つなので、続けて効くのは多くて 2 日。それより前の救済の日（直近 14 日に残っている日）は、もう知らせ終えたものとして扱う
 */
const RESCUE_NOTICE_LOOKBACK_DAYS = 2

/**
 * 今日（recent_days の末尾）より前の直近 2 日のうち、救済でお休みにした日を古い順に返す
 */
export const findRecentRescuedDates = (recentDays: readonly RecentDay[]): string[] =>
  recentDays
    .slice(-(RESCUE_NOTICE_LOOKBACK_DAYS + 1), -1)
    .filter(day => day.is_rescued)
    .map(day => day.date)

export const buildRescueNoticeMessage = ({
  available,
  recentDays,
  rescuedDates,
}: {
  available: number
  recentDays: readonly RecentDay[]
  rescuedDates: readonly string[]
}): string => {
  const yesterday = recentDays.at(-2)?.date
  const [firstDate] = rescuedDates
  const target = rescuedDates.length === 1
    ? `${firstDate === yesterday ? "昨日" : formatDayLabel(firstDate)}は`
    : `学習しなかった ${rescuedDates.length} 日を`
  return `${target}お休みにして、連続日数をつなぎました。救済は残り ${available} つです`
}

export const describeRecentDays = (recentDays: readonly RecentDay[]): string => {
  const studied = recentDays.filter(day => day.has_studied).length
  const rescued = recentDays.filter(day => day.is_rescued).length
  return rescued === 0
    ? `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日）`
    : `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日、救済でお休みにした日 ${rescued} 日）`
}

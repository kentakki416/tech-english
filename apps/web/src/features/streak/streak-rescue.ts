import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatDayLabel } from "@/libs/format"

type UserStreak = GetUserStatsResponse["streak"]

type RecentDay = UserStreak["recent_days"][number]

/**
 * 今日（recent_days の末尾）より前の直近の日のうち、救済でお休みにした日を古い順に返す。見るのは救済の上限の日数だけ。
 * 続けて効くのは多くて上限の日数なので、それより前の救済の日（直近 14 日に残っている日）は、もう知らせ終えたものとして扱う
 */
export const findRecentRescuedDates = (streak: Pick<UserStreak, "recent_days" | "rescues_max">): string[] =>
  streak.recent_days
    .slice(-(streak.rescues_max + 1), -1)
    .filter(day => day.is_rescued)
    .map(day => day.date)

/**
 * 救済の日が昨日まで続き、今日まだ学んでいなければ、救済は「今日学べば使う」見込みなので、つないだとは言わずに今日学ぶとつながると言う。
 * api は見込みの救済を今日の直前の空きにだけ当てるので、今日まだでも、最後の救済の日が昨日でなければ使用済み
 */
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
  const isTodayStudied = recentDays.at(-1)?.has_studied ?? false
  const isPending = !isTodayStudied && rescuedDates.at(-1) === yesterday
  const [firstDate] = rescuedDates
  const target = rescuedDates.length === 1
    ? `${firstDate === yesterday ? "昨日" : formatDayLabel(firstDate)}は`
    : `学習しなかった ${rescuedDates.length} 日を`
  return isPending
    ? `${target}救済でお休みにします。今日学ぶと、連続日数がつながります。救済は残り ${available} つです`
    : `${target}お休みにして、連続日数をつなぎました。救済は残り ${available} つです`
}

/**
 * 直近の日のマスの読み上げの文を作る。学習した日の数と、救済でお休みにした日があればその数を入れる
 */
export const describeRecentDays = (recentDays: readonly RecentDay[]): string => {
  const studied = recentDays.filter(day => day.has_studied).length
  const rescued = recentDays.filter(day => day.is_rescued).length
  return rescued === 0
    ? `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日）`
    : `直近 ${recentDays.length} 日の学習（学習した日 ${studied} 日、救済でお休みにした日 ${rescued} 日）`
}

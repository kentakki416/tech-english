import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatDayLabel } from "@/libs/format"

type UserStreak = GetUserStatsResponse["streak"]

type RecentDay = UserStreak["recent_days"][number]

export type StreakRescueRule = {
  earnIntervalDays: number
  max: number
}

/**
 * 救済の残りの数を文にする。1 つ以上なら残りの数を言い（数と「つ」の間では折らない）、0 なら「残り 0 つ」と言わずに救済が無いと言う
 */
export const describeRescuesLeft = (available: number): string =>
  // 0 のときは、まだ救済を持ったことのない人にも合う言い方にする
  available > 0 ? `救済は残り ${available}\u00a0つです` : "救済はありません"

/**
 * 救済のしくみ（学習しなかった日を自動でお休みにすること・増える間隔 earnIntervalDays と週のミッションの達成・持てる数 max）を説明する文を作る
 */
export const describeRescueRule = ({ earnIntervalDays, max }: StreakRescueRule): string =>
  `救済は、学習しなかった日を自動でお休みにして、連続日数を切らさないしくみです。連続 ${earnIntervalDays} 日ごとに 1 つ、週のミッションを達成した週にも 1 つ増え、${max} つまで持てます`

/**
 * 今日（recent_days の末尾）より前の直近の日のうち、救済でお休みにした日を古い順に返す。見るのは救済の上限の日数だけ
 */
export const findRecentRescuedDates = (streak: Pick<UserStreak, "recent_days" | "rescues_max">): string[] =>
  streak.recent_days
    // 続けて効くのは多くて上限の日数なので、それより前の救済の日（recent_days に残っている日）は、もう知らせ終えたものとして扱う
    .slice(-(streak.rescues_max + 1), -1)
    .filter(day => day.is_rescued)
    .map(day => day.date)

/**
 * 救済でお休みにした日（rescuedDates）を知らせる文を、救済の残りの数（available）を添えて作る。救済の日が昨日まで続き、今日まだ学んでいなければ、
 * 救済は「今日学べば使う」見込みなので、つないだとは言わずに今日学ぶとつながると言う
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
  // api は見込みの救済を今日の直前の空きにだけ当てるので、今日まだでも、最後の救済の日が昨日でなければ使用済み
  const isPending = !isTodayStudied && rescuedDates.at(-1) === yesterday
  const [firstDate] = rescuedDates
  const target = rescuedDates.length === 1
    ? `${firstDate === yesterday ? "昨日" : formatDayLabel(firstDate)}は`
    : `学習しなかった ${rescuedDates.length} 日を`
  return isPending
    ? `${target}救済でお休みにします。今日学ぶと、連続日数がつながります。${describeRescuesLeft(available)}`
    : `${target}お休みにして、連続日数をつなぎました。${describeRescuesLeft(available)}`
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

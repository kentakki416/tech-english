import { addDaysToDate, ADMIN_STATS_TIME_ZONE, ADMIN_STATS_UTC_OFFSET, type AdminStatsPeriod } from "@repo/domain"

import { convertDateToStartInstant, formatDateInTimeZone } from "./time-zone"

/**
 * 期間の範囲。from は日本時間の始まりの日の 0 時（全期間は null）、to は今。fromDate / toDate は日本時間の日付
 */
export type StatsPeriodRange = {
  bucket: "day" | "week"
  from: Date | null
  /**
   * 全期間は null
   */
  fromDate: string | null
  to: Date
  toDate: string
}

/**
 * 直近 N 日の期間の日数（今日を含む）
 */
const PERIOD_DAYS: Record<Exclude<AdminStatsPeriod, "all">, number> = { "30d": 30, "7d": 7 }

/**
 * admin の統計の期間（7d・30d・all）を、日本時間の今日を含む集計の範囲にする。7d / 30d は日ごと、all は週ごとに集計する範囲を返す
 */
export const resolveStatsPeriod = (period: AdminStatsPeriod, now: Date): StatsPeriodRange => {
  const toDate = formatDateInTimeZone(now, ADMIN_STATS_TIME_ZONE)
  if (period === "all") {
    return { bucket: "week", from: null, fromDate: null, to: now, toDate }
  }
  const fromDate = addDaysToDate(toDate, -(PERIOD_DAYS[period] - 1))
  return { bucket: "day", from: convertDateToStartInstant(fromDate, ADMIN_STATS_UTC_OFFSET), fromDate, to: now, toDate }
}

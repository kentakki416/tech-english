import { addDaysToDate, countDaysBetween } from "./learning-record"

const DAY_COUNT_ORIGIN_DATE = "1970-01-01"

/**
 * その日（`YYYY-MM-DD`）にログインせずに試せる問題の ID を、候補の ID の並びから選んで返す。1970-01-01 からの日数で候補を 1 日に 1 つずつ順に回す。
 * 候補が無ければ null
 */
export const pickTrialPassageId = (candidateIds: readonly number[], date: string): number | null => {
  if (candidateIds.length === 0) return null
  const dayCount = countDaysBetween(DAY_COUNT_ORIGIN_DATE, date)
  return candidateIds[dayCount % candidateIds.length] ?? null
}

/**
 * ログインせずに採点してよい問題かを判定する。today（`YYYY-MM-DD`）かその前日に試せる問題なら true
 */
export const isTrialPassageGradable = (candidateIds: readonly number[], passageId: number, today: string): boolean =>
  /**
   * 日付が変わる前に開いた問題を、変わった後に送っても採点できるよう、前日の問題も受け付ける
   */
  [today, addDaysToDate(today, -1)].some((date) => pickTrialPassageId(candidateIds, date) === passageId)

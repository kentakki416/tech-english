import { STREAK_MILESTONES, STREAK_RESCUE_EARN_INTERVAL, STREAK_RESCUE_MAX } from "../const/streak-rescue"
import type { RescuedStreakSummary, StreakRescue, StreakRescueUse } from "../types/streak-rescue"

import { addDaysToDate, calculateStreak, countDaysBetween } from "./learning-record"

const listUsedDates = (rescues: readonly StreakRescue[]): string[] =>
  rescues.flatMap((rescue) => (rescue.usedOn === null ? [] : [rescue.usedOn]))

/**
 * date から前の日へ、covered の日をたどって学んだ日に着くか
 */
const isConnectedToStudiedDate = (date: string, covered: ReadonlySet<string>, studied: ReadonlySet<string>): boolean => {
  for (let day = date; covered.has(day); day = addDaysToDate(day, -1)) {
    if (studied.has(day)) return true
  }
  return false
}

/**
 * 今日の直前の学ばなかった日（学んだ日にも使った救済の日にも入っていない日）の列に、未使用の救済を増えた日の古い順に 1 日ずつ当てる。
 * 足りなければ空（切れる。救済は減らさない）。今日より後の日付は見ない。
 * 当てるのは列の最初の日より前に増えた救済だけ（増えた日より後の日にしか使えない。学んだ日の行が後から消えても同じ）。
 * 列の前の日が救済の日で、そこから空きを挟まずに学んだ日までたどれないとき（学んだ日の行が後から消えたとき）は、つないでも連続にならないので使わない
 */
export const planStreakRescue = ({
  rescues,
  studyDates,
  today,
}: {
  rescues: readonly StreakRescue[]
  studyDates: readonly string[]
  today: string
}): StreakRescueUse[] => {
  const coveredBeforeToday = [...studyDates, ...listUsedDates(rescues)].filter((date) => date < today).sort()
  if (coveredBeforeToday.length === 0) return []
  const lastCovered = coveredBeforeToday[coveredBeforeToday.length - 1]
  if (!isConnectedToStudiedDate(lastCovered, new Set(coveredBeforeToday), new Set(studyDates))) return []

  const gapLength = countDaysBetween(lastCovered, today) - 1
  if (gapLength <= 0) return []
  const gapDates = Array.from({ length: gapLength }, (_, index) => addDaysToDate(lastCovered, index + 1))
  const usable = rescues
    .filter((rescue) => rescue.usedOn === null && rescue.earnedOn < gapDates[0])
    .sort((left, right) => left.earnedOn.localeCompare(right.earnedOn))
  if (gapDates.length > usable.length) return []
  return gapDates.map((usedOn, index) => ({ id: usable[index].id, usedOn }))
}

/**
 * availableCount は今持っている未使用の数（今日増えたものも含む）
 */
export const shouldEarnStreakRescue = ({ availableCount, current }: { availableCount: number, current: number }): boolean =>
  current > 0 && current % STREAK_RESCUE_EARN_INTERVAL === 0 && availableCount < STREAK_RESCUE_MAX

export const findStreakMilestone = (current: number): number | null =>
  STREAK_MILESTONES.find((milestone) => milestone === current) ?? null

/**
 * date の前日から続く救済の日を、古い順に返す
 */
export const findRescuedDatesBefore = (date: string, rescuedDates: readonly string[]): string[] => {
  const rescued = new Set(rescuedDates)
  const found: string[] = []
  for (let day = addDaysToDate(date, -1); rescued.has(day); day = addDaysToDate(day, -1)) {
    found.unshift(day)
  }
  return found
}

/**
 * 今日学べば使われる見込みの日（planStreakRescue の日）も救済の日にする（朝に開いて 0 に見え、学ぶと戻る、を避けるため）
 */
export const calculateStreakWithRescues = ({
  rescues,
  studyDates,
  today,
}: {
  rescues: readonly StreakRescue[]
  studyDates: readonly string[]
  today: string
}): RescuedStreakSummary => {
  const pendingDates = planStreakRescue({ rescues, studyDates, today }).map((use) => use.usedOn)
  const rescuedDates = [...listUsedDates(rescues), ...pendingDates].sort()
  const unusedCount = rescues.filter((rescue) => rescue.usedOn === null).length
  return {
    ...calculateStreak(studyDates, today, rescuedDates),
    availableRescueCount: unusedCount - pendingDates.length,
    rescuedDates,
  }
}

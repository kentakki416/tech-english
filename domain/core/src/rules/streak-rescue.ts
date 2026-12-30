import { STREAK_MILESTONES, STREAK_RESCUE_EARN_INTERVAL, STREAK_RESCUE_MAX } from "../const/streak-rescue"
import type { StreakSummary } from "../types/goal"
import type { RescuedStreakSummary, StreakMilestoneStatus, StreakRescue, StreakRescueUse } from "../types/streak-rescue"

import { addDaysToDate, calculateStreak, countDaysBetween } from "./learning-record"

/**
 * 救済のうち使ったものの、使った日（usedOn）を並べる
 */
const listUsedDates = (rescues: readonly StreakRescue[]): string[] =>
  rescues.flatMap((rescue) => (rescue.usedOn === null ? [] : [rescue.usedOn]))

/**
 * date から前の日へ、学んだ日か救済の日（coveredDateSet）をたどって、学んだ日に着くかを判定する
 */
const isConnectedToStudiedDate = (date: string, coveredDateSet: ReadonlySet<string>, studyDateSet: ReadonlySet<string>): boolean => {
  for (let day = date; coveredDateSet.has(day); day = addDaysToDate(day, -1)) {
    if (studyDateSet.has(day)) return true
  }
  return false
}

/**
 * 連続学習日数を切らさないための救済の使い方を決める。今日の直前の学ばなかった日（学んだ日にも使った救済の日にも入っていない日）の列に、
 * 列の最初の日より前に増えた未使用の救済を、増えた日の古い順に 1 日ずつ当て、救済と当てた日の組を返す。今日より後の日付は見ない。
 * 救済が足りないとき（切れる。救済は減らさない）と、列の前の日が救済の日で、そこから空きを挟まずに学んだ日までたどれないときは空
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
  const lastCoveredDate = coveredBeforeToday[coveredBeforeToday.length - 1]
  // 学んだ日の行が後から消えて、救済の日から学んだ日までたどれないときは、救済でつないでも連続にならない
  if (!isConnectedToStudiedDate(lastCoveredDate, new Set(coveredBeforeToday), new Set(studyDates))) return []

  const gapLength = countDaysBetween(lastCoveredDate, today) - 1
  if (gapLength <= 0) return []
  const gapDates = Array.from({ length: gapLength }, (_, index) => addDaysToDate(lastCoveredDate, index + 1))
  // 救済は増えた日より後の日にしか使えない（学んだ日の行が後から消えても同じ）
  const usableRescues = rescues
    .filter((rescue) => rescue.usedOn === null && rescue.earnedOn < gapDates[0])
    .sort((left, right) => left.earnedOn.localeCompare(right.earnedOn))
  if (gapDates.length > usableRescues.length) return []
  return gapDates.map((usedOn, index) => ({ id: usableRescues[index].id, usedOn }))
}

/**
 * 今持っている未使用の救済の数（availableCount）が STREAK_RESCUE_MAX より少なく、救済をもう 1 つ持てるかを判定する
 */
export const canEarnStreakRescue = (availableCount: number): boolean => availableCount < STREAK_RESCUE_MAX

/**
 * 連続学習日数で救済が 1 つ増えるかを決める。今の連続（current）が STREAK_RESCUE_EARN_INTERVAL 日ごとの日で、
 * 今持っている未使用の救済の数（availableCount。今日増えたものも含む）が STREAK_RESCUE_MAX より少なければ true
 */
export const shouldEarnStreakRescue = ({ availableCount, current }: { availableCount: number, current: number }): boolean =>
  current > 0 && current % STREAK_RESCUE_EARN_INTERVAL === 0 && canEarnStreakRescue(availableCount)

/**
 * 連続学習日数が節目（STREAK_MILESTONES）の日数ちょうどなら、その日数を返す。節目でなければ null
 */
export const findStreakMilestone = (current: number): number | null =>
  STREAK_MILESTONES.find((milestone) => milestone === current) ?? null

/**
 * 節目（STREAK_MILESTONES の順）ごとに、取ったか（最長の連続日数 longest が節目の日数以上か）と、取っていなければ今の連続日数 current から
 * あと何日で届くかを返す。一度取った節目は、今の連続が切れても取ったまま
 */
export const listStreakMilestoneStatuses = ({ current, longest }: StreakSummary): StreakMilestoneStatus[] =>
  STREAK_MILESTONES.map((days) => {
    const isAchieved = longest >= days
    return { days, isAchieved, remainingDays: isAchieved ? 0 : days - current }
  })

/**
 * date の前日からさかのぼって途切れずに続く救済の日（rescuedDates のうち）を、古い順に返す
 */
export const findRescuedDatesBefore = (date: string, rescuedDates: readonly string[]): string[] => {
  const rescuedDateSet = new Set(rescuedDates)
  const continuousRescuedDates: string[] = []
  for (let day = addDaysToDate(date, -1); rescuedDateSet.has(day); day = addDaysToDate(day, -1)) {
    continuousRescuedDates.unshift(day)
  }
  return continuousRescuedDates
}

/**
 * 救済の日でつないだ連続学習日数（今の連続と最長）を求める。使った救済の日と、今日学べば使われる見込みの日を救済の日とし、
 * 救済の日の一覧と、まだ使える救済の数も返す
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
  // 朝に開いて 0 に見え、学ぶと戻る、を避けるため、今日学べば使われる見込みの日（planStreakRescue の日）も救済の日にする
  const pendingRescueDates = planStreakRescue({ rescues, studyDates, today }).map((use) => use.usedOn)
  const rescuedDates = [...listUsedDates(rescues), ...pendingRescueDates].sort()
  const unusedRescueCount = rescues.filter((rescue) => rescue.usedOn === null).length
  return {
    ...calculateStreak(studyDates, today, rescuedDates),
    availableRescueCount: unusedRescueCount - pendingRescueDates.length,
    rescuedDates,
  }
}

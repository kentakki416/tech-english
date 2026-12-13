import { STUDY_WEEKDAYS } from "../const/study-schedule"
import type { WeekRange } from "../types/goal"
import type { SavedStudySchedule, StudyPlanDay, StudySchedule, StudyWeekday } from "../types/study-schedule"

import { addDaysToDate, countDaysBetween, getWeekRange } from "./learning-record"

const SECONDS_PER_MINUTE = 60

/**
 * 予定から週の目標の分数（学ぶ曜日の数 × 1 日の分数）を出す
 */
export const calculateWeeklyStudyMinutes = (schedule: StudySchedule): number =>
  schedule.weekdays.length * schedule.dailyMinutes

/**
 * 学ぶ曜日を月曜からの順に並べる。重複は 1 つにする
 */
export const sortStudyWeekdays = (weekdays: readonly StudyWeekday[]): StudyWeekday[] =>
  STUDY_WEEKDAYS.filter((weekday) => weekdays.includes(weekday))

/**
 * 日付（`YYYY-MM-DD`）の曜日を返す
 */
export const convertDateToStudyWeekday = (date: string): StudyWeekday =>
  STUDY_WEEKDAYS[countDaysBetween(getWeekRange(date).start, date)]

/**
 * date が予定した日か（今の予定の曜日で、今の予定にした週の月曜から後の日か）を返す。予定が無ければ false
 */
export const isPlannedStudyDate = (savedSchedule: SavedStudySchedule | null, date: string): boolean => {
  if (savedSchedule === null) return false
  /**
   * 予定の履歴を持たないので、今の予定を昔の日に当てはめない。週の目標を今の予定から出すので、今の予定にした週は月曜から今の予定で数える
   */
  if (date < getWeekRange(savedSchedule.savedDate).start) return false
  return savedSchedule.schedule.weekdays.includes(convertDateToStudyWeekday(date))
}

/**
 * week の 7 日（月曜〜日曜）について、予定した日か・学習したか・学習した分・予定した日に 1 日の分数に届いたかを返す。
 * studies は学習した日だけの、日ごとの学習秒数
 */
export const buildWeeklyStudyPlanDays = (
  savedSchedule: SavedStudySchedule,
  week: WeekRange,
  studies: readonly { date: string, studySeconds: number }[],
): StudyPlanDay[] => {
  const studySecondsByDate = new Map(studies.map((study) => [study.date, study.studySeconds]))
  return STUDY_WEEKDAYS.map((_, index) => {
    const date = addDaysToDate(week.start, index)
    const studySeconds = studySecondsByDate.get(date)
    const isPlanned = isPlannedStudyDate(savedSchedule, date)
    /**
     * 届いたかは、表示の分の切り捨てに左右されないよう秒で判定する
     */
    const isReached = isPlanned && studySeconds !== undefined && studySeconds >= savedSchedule.schedule.dailyMinutes * SECONDS_PER_MINUTE
    return {
      date,
      hasStudied: studySeconds !== undefined,
      isPlanned,
      isReached,
      studyMinutes: Math.floor((studySeconds ?? 0) / SECONDS_PER_MINUTE),
    }
  })
}

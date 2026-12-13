import { DEFAULT_STUDY_DAILY_MINUTES, STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "../const/study-schedule"
import type { WeekRange } from "../types/goal"
import type {
  SavedStudySchedule,
  StudyDailyMinutes,
  StudyPlanDay,
  StudySchedule,
  StudyWeekday,
  WeeklyGoal,
} from "../types/study-schedule"

import { addDaysToDate, countDaysBetween, getWeekRange } from "./learning-record"

const SECONDS_PER_MINUTE = 60

/**
 * 予定から週の目標の分数（学ぶ曜日の数 × 1 日の分数）を出す
 */
export const calculateWeeklyStudyMinutes = (schedule: StudySchedule): number =>
  schedule.weekdays.length * schedule.dailyMinutes

/**
 * 予定を、予定に置き換える前の週の目標の形（学習時間の分）に直す。予定が無ければ null
 */
export const convertStudyScheduleToWeeklyGoal = (schedule: StudySchedule | null): WeeklyGoal | null =>
  schedule === null ? null : { metric: "minutes", target: calculateWeeklyStudyMinutes(schedule) }

/**
 * 週の目標を予定に直す。学習時間は毎日学ぶ予定にし、1 日の分数は 7 日分が週の目標に一番近い選択肢（同じ近さなら長い方）にする。
 * 問題数は既定の予定（毎日 10 分）にする
 */
export const convertWeeklyGoalToStudySchedule = (weeklyGoal: WeeklyGoal): StudySchedule => {
  const weekdays = [...STUDY_WEEKDAYS]
  /**
   * 問題数は 1 問にかかる時間が問題ごとに違い、分に直せないため
   */
  if (weeklyGoal.metric === "passages") {
    return { dailyMinutes: DEFAULT_STUDY_DAILY_MINUTES, weekdays }
  }
  /**
   * 1 日の分数で毎日学んだときの週の分数と、週の目標との差を返す
   */
  const measureDistance = (minutes: StudyDailyMinutes) => Math.abs(minutes * weekdays.length - weeklyGoal.target)
  /**
   * 選択肢は短い順なので、同じ近さなら後の（長い）方が残る
   */
  const dailyMinutes = STUDY_DAILY_MINUTES.reduce<StudyDailyMinutes>(
    (nearest, minutes) => (measureDistance(minutes) <= measureDistance(nearest) ? minutes : nearest),
    STUDY_DAILY_MINUTES[0],
  )
  return { dailyMinutes, weekdays }
}

/**
 * 週の目標で保存を頼まれたときに、保存する予定を決める。週の目標が無ければ null、今の予定から出る週の目標と同じなら今の予定、違えば週の目標を直した予定を返す
 */
export const resolveStudyScheduleFromWeeklyGoal = (
  current: StudySchedule | null,
  weeklyGoal: WeeklyGoal | null,
): StudySchedule | null => {
  if (weeklyGoal === null) return null
  /**
   * 週の目標しか送らない画面で目標の文だけを直したときに、選んだ曜日を毎日に変えないため
   */
  if (current !== null && weeklyGoal.metric === "minutes" && weeklyGoal.target === calculateWeeklyStudyMinutes(current)) {
    return current
  }
  return convertWeeklyGoalToStudySchedule(weeklyGoal)
}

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

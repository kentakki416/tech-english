import type { PathForecast, PathProgress, PathUnitForecast } from "../types/learning-path"
import type { StudySchedule } from "../types/study-schedule"

import { addDaysToDate } from "./learning-record"
import { convertDateToStudyWeekday } from "./study-schedule"

/**
 * 学習パスの見通しを、残りのマスの目安の時間（minutes）と予定（学ぶ曜日と 1 日の分数）から求める。
 * 明日から予定した日ごとに 1 日の分数ずつ、定義の順にまだ埋まっていないマス（取り残しを含む）を進めるとして、終えていないユニットが終わる日を返す。
 * 鍵のマスのあるユニットで止めてその番号を返し、targetDate までに終わるユニットのうち一番先のものの番号も返す
 */
export const forecastPathCompletion = ({
  progress,
  schedule,
  targetDate,
  today,
}: {
  progress: PathProgress
  schedule: StudySchedule
  targetDate: string | null
  today: string
}): PathForecast => {
  const units: PathUnitForecast[] = []
  let lockedUnitNumber: number | null = null
  let remainingMinutes = 0
  let date = today
  let passedPlannedDayCount = 0
  for (const [index, unit] of progress.units.entries()) {
    if (unit.isCompleted) continue
    /**
     * 鍵のマスは今のプランでは埋められず、その先のユニットにも進めないので、ここから先は見通さない
     */
    if (unit.tiles.some((tile) => tile.state === "locked")) {
      lockedUnitNumber = index + 1
      break
    }
    remainingMinutes += unit.tiles.reduce((sum, tile) => (tile.completedAt === null ? sum + tile.tile.minutes : sum), 0)
    /**
     * 目安の時間が 0 分のマスだけが残ったユニットも、次の予定した日に終わるとみなす
     */
    const neededPlannedDayCount = Math.max(Math.ceil(remainingMinutes / schedule.dailyMinutes), 1)
    while (passedPlannedDayCount < neededPlannedDayCount) {
      date = addDaysToDate(date, 1)
      if (schedule.weekdays.includes(convertDateToStudyWeekday(date))) passedPlannedDayCount += 1
    }
    units.push({ completionDate: date, title: unit.unit.title, unitNumber: index + 1 })
  }
  /**
   * units は終わる日の順なので、目標日までに終わるものの最後が一番先のユニット
   */
  const unitsByTargetDate = targetDate === null ? [] : units.filter((unit) => unit.completionDate <= targetDate)
  const targetUnit = unitsByTargetDate[unitsByTargetDate.length - 1] ?? null
  return { lockedUnitNumber, targetUnitNumber: targetUnit?.unitNumber ?? null, units }
}

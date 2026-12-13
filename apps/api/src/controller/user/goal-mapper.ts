import type { GetUserGoalResponse } from "@repo/api-schema"
import type { UserGoal } from "@repo/domain"

/**
 * 目標（目標の文・目標日・予定）を API のレスポンスの形にする
 */
export const convertUserGoalToResponse = (goal: UserGoal): NonNullable<GetUserGoalResponse["goal"]> => ({
  goal_text: goal.goalText,
  study_schedule: goal.studySchedule === null
    ? null
    : { daily_minutes: goal.studySchedule.dailyMinutes, weekdays: goal.studySchedule.weekdays },
  target_date: goal.targetDate,
})

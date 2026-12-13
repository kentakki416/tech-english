import type { GetUserGoalResponse } from "@repo/api-schema"
import { convertStudyScheduleToWeeklyGoal, type UserGoal } from "@repo/domain"

/**
 * 目標（目標の文・目標日・予定と、予定から出す週の目標）を API のレスポンスの形にする
 */
export const convertUserGoalToResponse = (goal: UserGoal): NonNullable<GetUserGoalResponse["goal"]> => {
  const weeklyGoal = convertStudyScheduleToWeeklyGoal(goal.studySchedule)
  return {
    goal_text: goal.goalText,
    study_schedule: goal.studySchedule === null
      ? null
      : { daily_minutes: goal.studySchedule.dailyMinutes, weekdays: goal.studySchedule.weekdays },
    target_date: goal.targetDate,
    weekly_metric: weeklyGoal?.metric ?? null,
    weekly_target: weeklyGoal?.target ?? null,
  }
}

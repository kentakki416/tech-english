import { GOAL_METRICS } from "../const/goal"
import type { GoalMetric } from "../types/goal"

/**
 * 文字列が目標の指標（GOAL_METRICS）のどれかかを判定し、GoalMetric に絞り込む
 */
export const isGoalMetric = (value: string): value is GoalMetric =>
  (GOAL_METRICS as readonly string[]).includes(value)

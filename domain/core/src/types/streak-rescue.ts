import type { StreakSummary } from "./goal"

export type StreakRescue = {
  id: number
  earnedOn: string
  usedOn: string | null
  userId: number
  createdAt: Date
  updatedAt: Date
}

export type StreakRescueUse = {
  id: number
  usedOn: string
}

/**
 * rescuedDates は使った日と、今日学べば使われる見込みの日（古い順）。availableRescueCount は見込みの分を引いた数
 */
export type RescuedStreakSummary = StreakSummary & {
  availableRescueCount: number
  rescuedDates: string[]
}

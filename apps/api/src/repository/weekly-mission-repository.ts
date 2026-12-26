import type { WeeklyMission } from "@repo/domain"

import type { TransactionReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type InsertWeeklyMissionInput = Pick<WeeklyMission, "targets" | "userId" | "weekStart">

export type MarkWeeklyMissionCompletedInput = Pick<WeeklyMission, "rescueEarned"> & {
  completedActivityKey: string
  completedAt: Date
}

/**
 * 週のミッション（weekly_missions。1 ユーザー 1 週 1 行）のリポジトリ
 */
export interface WeeklyMissionRepository {
  /**
   * そのユーザーの、weekStart（週の月曜）の週のミッションを返す。無ければ null
   */
  findByWeek(userId: number, weekStart: string, options?: TransactionReadOptions): Promise<WeeklyMission | null>
  /**
   * 週のミッションの行を作って返す。同じユーザーの同じ週の行があれば作らず、その行を返す
   */
  insertIfAbsent(input: InsertWeeklyMissionInput, tx: TransactionContext): Promise<WeeklyMission>
  /**
   * 週のミッションに達成を書く。未達成（completed_at が NULL）の行だけを更新する
   */
  markCompleted(id: number, input: MarkWeeklyMissionCompletedInput, tx: TransactionContext): Promise<void>
}

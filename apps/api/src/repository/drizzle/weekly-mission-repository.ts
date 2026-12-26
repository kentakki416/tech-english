import { and, DrizzleClient, eq, isNull, weeklyMissions } from "@repo/db"
import type { WeeklyMission } from "@repo/domain"

import type { TransactionReadOptions } from "../read-options"
import type { TransactionContext } from "../transaction"
import type { InsertWeeklyMissionInput, MarkWeeklyMissionCompletedInput, WeeklyMissionRepository } from "../weekly-mission-repository"

import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"

type WeeklyMissionRow = typeof weeklyMissions.$inferSelect

/**
 * weekly_missions テーブルの行を domain の WeeklyMission の形に写す。3 つの target カラムを targets にまとめる
 */
const convertWeeklyMissionRowToDomain = (row: WeeklyMissionRow): WeeklyMission => ({
  id: row.id,
  completedActivityKey: row.completedActivityKey,
  completedAt: row.completedAt,
  rescueEarned: row.rescueEarned,
  targets: { grammar: row.grammarTarget, reading: row.readingTarget, vocabulary: row.vocabularyTarget },
  userId: row.userId,
  weekStart: row.weekStart,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

export class DrizzleWeeklyMissionRepository implements WeeklyMissionRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByWeek(userId: number, weekStart: string, options?: TransactionReadOptions): Promise<WeeklyMission | null> {
    const [row] = await resolveDrizzleReader(this._db, options)
      .select()
      .from(weeklyMissions)
      .where(and(eq(weeklyMissions.userId, userId), eq(weeklyMissions.weekStart, weekStart)))
    return row ? convertWeeklyMissionRowToDomain(row) : null
  }

  public async insertIfAbsent(input: InsertWeeklyMissionInput, tx: TransactionContext): Promise<WeeklyMission> {
    const [inserted] = await resolveDrizzleClient(this._db, tx)
      .insert(weeklyMissions)
      .values({
        grammarTarget: input.targets.grammar,
        readingTarget: input.targets.reading,
        userId: input.userId,
        vocabularyTarget: input.targets.vocabulary,
        weekStart: input.weekStart,
      })
      .onConflictDoNothing({ target: [weeklyMissions.userId, weeklyMissions.weekStart] })
      .returning()
    if (inserted) return convertWeeklyMissionRowToDomain(inserted)
    const existing = await this.findByWeek(input.userId, input.weekStart, { tx })
    /**
     * 一意に当たったので、同じ週の行はほかの活動が作ってある
     */
    if (!existing) throw new Error(`Weekly mission not found after conflict: userId=${input.userId} weekStart=${input.weekStart}`)
    return existing
  }

  public async markCompleted(id: number, input: MarkWeeklyMissionCompletedInput, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .update(weeklyMissions)
      .set({ completedActivityKey: input.completedActivityKey, completedAt: input.completedAt, rescueEarned: input.rescueEarned })
      .where(and(eq(weeklyMissions.id, id), isNull(weeklyMissions.completedAt)))
  }
}

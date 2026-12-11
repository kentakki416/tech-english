import { DrizzleClient, eq, userGoals } from "@repo/db"
import type { UserGoal } from "@repo/domain"

import type { UpsertUserGoalInput, UserGoalRepository } from "../user-goal-repository"

type UserGoalRow = typeof userGoals.$inferSelect

export class DrizzleUserGoalRepository implements UserGoalRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number): Promise<UserGoal | null> {
    const [row] = await this._db.select().from(userGoals).where(eq(userGoals.userId, userId))
    return row ? this._convertUserGoalRowToDomain(row) : null
  }

  public async upsertByUserId(userId: number, data: UpsertUserGoalInput): Promise<UserGoal> {
    const values = {
      goalText: data.goalText,
      targetDate: data.targetDate,
      weeklyMetric: data.weeklyMetric,
      weeklyTarget: data.weeklyTarget,
    }
    const [row] = await this._db
      .insert(userGoals)
      .values({ ...values, userId })
      /**
       * user_id の unique index を ON CONFLICT の対象にして 1 文で upsert する
       */
      .onConflictDoUpdate({ set: { ...values, updatedAt: new Date() }, target: userGoals.userId })
      .returning()
    return this._convertUserGoalRowToDomain(row)
  }

  /**
   * user_goals テーブルの行を domain の UserGoal の形に写す
   */
  private _convertUserGoalRowToDomain(row: UserGoalRow): UserGoal {
    return {
      id: row.id,
      goalText: row.goalText,
      /**
       * target_date は mode: "string" なので YYYY-MM-DD のまま
       */
      targetDate: row.targetDate,
      userId: row.userId,
      weeklyMetric: row.weeklyMetric,
      weeklyTarget: row.weeklyTarget,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

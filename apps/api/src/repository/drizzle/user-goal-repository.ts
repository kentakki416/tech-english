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
      dailyMinutes: data.studySchedule?.dailyMinutes ?? null,
      goalText: data.goalText,
      studyWeekdays: data.studySchedule?.weekdays ?? null,
      targetDate: data.targetDate,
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
       * 曜日と分数は CHECK 制約で両方あるか両方 NULL
       */
      studySchedule:
        row.studyWeekdays === null || row.dailyMinutes === null
          ? null
          : { dailyMinutes: row.dailyMinutes, weekdays: row.studyWeekdays },
      /**
       * target_date は mode: "string" なので YYYY-MM-DD のまま
       */
      targetDate: row.targetDate,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

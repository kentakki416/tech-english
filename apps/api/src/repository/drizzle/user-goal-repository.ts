import { DrizzleClient, eq, sql, userGoals } from "@repo/db"
import { convertStudyScheduleToWeeklyGoal, resolveStudyScheduleFromWeeklyGoal, type UserGoal } from "@repo/domain"

import type { ReadOptions } from "../read-options"
import type { UpsertUserGoalInput, UserGoalRepository } from "../user-goal-repository"

import { convertInstantToUtcTimestamp } from "./utc-timestamp"

type UserGoalRow = typeof userGoals.$inferSelect

export class DrizzleUserGoalRepository implements UserGoalRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number, options?: ReadOptions): Promise<UserGoal | null> {
    const reader = options?.fromPrimary ? this._db.$primary : this._db
    const [row] = await reader.select().from(userGoals).where(eq(userGoals.userId, userId))
    return row ? this._convertUserGoalRowToDomain(row) : null
  }

  public async upsertByUserId(userId: number, data: UpsertUserGoalInput): Promise<UserGoal> {
    const weeklyGoal = convertStudyScheduleToWeeklyGoal(data.studySchedule)
    const values = {
      dailyMinutes: data.studySchedule?.dailyMinutes ?? null,
      goalText: data.goalText,
      studyWeekdays: data.studySchedule?.weekdays ?? null,
      targetDate: data.targetDate,
      /**
       * 前の版の api は週の目標の列だけを読むので、前の版に戻しても今の予定が見えるよう、予定から出した値も書く
       */
      weeklyMetric: weeklyGoal?.metric ?? null,
      weeklyTarget: weeklyGoal?.target ?? null,
    }
    const now = new Date()
    const [row] = await this._db
      .insert(userGoals)
      .values({ ...values, studyScheduleUpdatedAt: now, userId, updatedAt: now })
      /**
       * user_id の unique index を ON CONFLICT の対象にして 1 文で upsert する
       */
      .onConflictDoUpdate({
        set: {
          ...values,
          /**
           * 同時に保存されても書く直前の行と比べるよう、予定が変わったかは SQL の中で比べる
           */
          studyScheduleUpdatedAt: sql`CASE
            WHEN ${userGoals.studyWeekdays} IS NOT DISTINCT FROM excluded.${sql.identifier(userGoals.studyWeekdays.name)}
              AND ${userGoals.dailyMinutes} IS NOT DISTINCT FROM excluded.${sql.identifier(userGoals.dailyMinutes.name)}
            THEN ${userGoals.studyScheduleUpdatedAt}
            ELSE ${convertInstantToUtcTimestamp(now)}
          END`,
          updatedAt: now,
        },
        target: userGoals.userId,
      })
      .returning()
    return this._convertUserGoalRowToDomain(row)
  }

  /**
   * user_goals テーブルの行を domain の UserGoal の形に写す。週の目標の列が予定から出る値と食い違えば、週の目標を予定に直して返す
   */
  private _convertUserGoalRowToDomain(row: UserGoalRow): UserGoal {
    /**
     * 曜日と分数は CHECK 制約で両方あるか両方 NULL
     */
    const storedStudySchedule = row.studyWeekdays === null || row.dailyMinutes === null
      ? null
      : { dailyMinutes: row.dailyMinutes, weekdays: row.studyWeekdays }
    /**
     * 指標と値は CHECK 制約で両方あるか両方 NULL
     */
    const storedWeeklyGoal = row.weeklyMetric === null || row.weeklyTarget === null
      ? null
      : { metric: row.weeklyMetric, target: row.weeklyTarget }
    return {
      id: row.id,
      goalText: row.goalText,
      /**
       * この版の api は週の目標の列を予定と合わせて書くので、食い違うのは migration の後に前の版の api が週の目標だけを書いた行
       */
      studySchedule: resolveStudyScheduleFromWeeklyGoal(storedStudySchedule, storedWeeklyGoal),
      studyScheduleUpdatedAt: row.studyScheduleUpdatedAt,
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

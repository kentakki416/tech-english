import { desc, DrizzleClient, eq, userPlanChanges } from "@repo/db"
import type { UserPlanChange } from "@repo/domain"

import type { TransactionContext } from "../transaction"
import type { UserPlanChangeRepository } from "../user-plan-change-repository"

import { resolveDrizzleClient } from "./transaction-runner"

type UserPlanChangeRow = typeof userPlanChanges.$inferSelect

export class DrizzleUserPlanChangeRepository implements UserPlanChangeRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async create(change: Omit<UserPlanChange, "id" | "createdAt" | "updatedAt">, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx).insert(userPlanChanges).values({ ...change, updatedAt: new Date() })
  }

  public async findRecentByUserId(userId: number, limit: number): Promise<UserPlanChange[]> {
    const rows = await this._db
      .select()
      .from(userPlanChanges)
      .where(eq(userPlanChanges.userId, userId))
      .orderBy(desc(userPlanChanges.changedAt), desc(userPlanChanges.id))
      .limit(limit)
    return rows.map((row) => this._convertUserPlanChangeRowToDomain(row))
  }

  /**
   * user_plan_changes テーブルの行を domain の UserPlanChange の形に写す
   */
  private _convertUserPlanChangeRowToDomain(row: UserPlanChangeRow): UserPlanChange {
    return {
      id: row.id,
      changedAt: row.changedAt,
      endsAt: row.endsAt,
      fromPlan: row.fromPlan,
      reason: row.reason,
      source: row.source,
      toPlan: row.toPlan,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

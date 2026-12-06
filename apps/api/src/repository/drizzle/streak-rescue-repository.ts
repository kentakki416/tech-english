import { and, asc, DrizzleClient, eq, isNull, streakRescues } from "@repo/db"
import type { StreakRescue, StreakRescueUse } from "@repo/domain"

import type { TransactionReadOptions } from "../read-options"
import type { StreakRescueRepository } from "../streak-rescue-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

type StreakRescueRow = typeof streakRescues.$inferSelect

const convertRowToDomain = (row: StreakRescueRow): StreakRescue => ({
  id: row.id,
  earnedOn: row.earnedOn,
  usedOn: row.usedOn,
  userId: row.userId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

export class DrizzleStreakRescueRepository implements StreakRescueRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number, options?: TransactionReadOptions): Promise<StreakRescue[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(streakRescues)
      .where(eq(streakRescues.userId, userId))
      .orderBy(asc(streakRescues.earnedOn), asc(streakRescues.id))
    return rows.map(convertRowToDomain)
  }

  public async insertEarned(userId: number, earnedOn: string, tx: TransactionContext): Promise<boolean> {
    const inserted = await resolveDrizzleClient(this._db, tx)
      .insert(streakRescues)
      .values({ earnedOn, userId })
      .onConflictDoNothing({ target: [streakRescues.userId, streakRescues.earnedOn] })
      .returning({ id: streakRescues.id })
    return inserted.length > 0
  }

  /**
   * 救済は最大 2 つなので 1 行ずつ更新する
   */
  public async markUsed(uses: readonly StreakRescueUse[], tx: TransactionContext): Promise<void> {
    const client = resolveDrizzleClient(this._db, tx)
    for (const use of uses) {
      await client
        .update(streakRescues)
        .set({ usedOn: use.usedOn })
        .where(and(eq(streakRescues.id, use.id), isNull(streakRescues.usedOn)))
    }
  }

  private _resolveReader(options?: TransactionReadOptions) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}

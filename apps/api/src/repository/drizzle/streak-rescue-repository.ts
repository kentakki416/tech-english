import { and, asc, DrizzleClient, eq, isNull, streakRescues } from "@repo/db"
import type { StreakRescue, StreakRescueReason, StreakRescueUse } from "@repo/domain"

import type { TransactionReadOptions } from "../read-options"
import type { StreakRescueRepository } from "../streak-rescue-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"

type StreakRescueRow = typeof streakRescues.$inferSelect

/**
 * streak_rescues テーブルの行を domain の StreakRescue の形に写す
 */
const convertStreakRescueRowToDomain = (row: StreakRescueRow): StreakRescue => ({
  id: row.id,
  earnedOn: row.earnedOn,
  reason: row.reason,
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
    const rows = await resolveDrizzleReader(this._db, options)
      .select()
      .from(streakRescues)
      .where(eq(streakRescues.userId, userId))
      .orderBy(asc(streakRescues.earnedOn), asc(streakRescues.id))
    return rows.map(convertStreakRescueRowToDomain)
  }

  public async insertEarned(userId: number, earnedOn: string, reason: StreakRescueReason, tx: TransactionContext): Promise<boolean> {
    const inserted = await resolveDrizzleClient(this._db, tx)
      .insert(streakRescues)
      .values({ earnedOn, reason, userId })
      /**
       * 一意の列を名指しせず、どの一意に当たっても入れずに false を返す。一意の列が変わってもこのコードを変えずに済むようにするため
       */
      .onConflictDoNothing()
      .returning({ id: streakRescues.id })
    return inserted.length > 0
  }

  public async markUsed(uses: readonly StreakRescueUse[], tx: TransactionContext): Promise<void> {
    const client = resolveDrizzleClient(this._db, tx)
    /**
     * 救済は最大 2 つなので 1 行ずつ更新する
     */
    for (const use of uses) {
      await client
        .update(streakRescues)
        .set({ usedOn: use.usedOn })
        .where(and(eq(streakRescues.id, use.id), isNull(streakRescues.usedOn)))
    }
  }
}

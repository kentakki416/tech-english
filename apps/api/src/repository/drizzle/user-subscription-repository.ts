import { DrizzleClient, eq, userSubscriptions } from "@repo/db"
import type { UserSubscription } from "@repo/domain"

import type { TransactionReadOptions } from "../read-options"
import type { TransactionContext } from "../transaction"
import type { UpsertUserSubscriptionInput, UserSubscriptionRepository } from "../user-subscription-repository"

import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"

type UserSubscriptionRow = typeof userSubscriptions.$inferSelect

export class DrizzleUserSubscriptionRepository implements UserSubscriptionRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number, options?: TransactionReadOptions): Promise<UserSubscription | null> {
    const [row] = await resolveDrizzleReader(this._db, options).select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId))
    return row ? this._convertUserSubscriptionRowToDomain(row) : null
  }

  public async upsert(subscription: UpsertUserSubscriptionInput, tx: TransactionContext): Promise<void> {
    const now = new Date()
    await resolveDrizzleClient(this._db, tx)
      .insert(userSubscriptions)
      .values({ ...subscription, updatedAt: now })
      .onConflictDoUpdate({ set: { ...subscription, updatedAt: now }, target: userSubscriptions.userId })
  }

  /**
   * user_subscriptions テーブルの行を domain の UserSubscription の形に写す
   */
  private _convertUserSubscriptionRowToDomain(row: UserSubscriptionRow): UserSubscription {
    return {
      id: row.id,
      billingInterval: row.billingInterval,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
      endsAt: row.endsAt,
      note: row.note,
      plan: row.plan,
      source: row.source,
      startsAt: row.startsAt,
      status: row.status,
      stripeSubscriptionId: row.stripeSubscriptionId,
      trialEndsAt: row.trialEndsAt,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

import { DrizzleClient, eq, userSubscriptions } from "@repo/db"
import type { UserSubscription } from "@repo/domain"

import type { UserSubscriptionRepository } from "../user-subscription-repository"

type UserSubscriptionRow = typeof userSubscriptions.$inferSelect

export class DrizzleUserSubscriptionRepository implements UserSubscriptionRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number): Promise<UserSubscription | null> {
    const [row] = await this._db.select().from(userSubscriptions).where(eq(userSubscriptions.userId, userId))
    return row ? this._convertUserSubscriptionRowToDomain(row) : null
  }

  /**
   * user_subscriptions テーブルの行を domain の UserSubscription の形に写す
   */
  private _convertUserSubscriptionRowToDomain(row: UserSubscriptionRow): UserSubscription {
    return {
      id: row.id,
      endsAt: row.endsAt,
      note: row.note,
      plan: row.plan,
      source: row.source,
      startsAt: row.startsAt,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

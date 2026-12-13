import { DrizzleClient, userPlanChanges } from "@repo/db"
import type { UserPlanChange } from "@repo/domain"

import type { TransactionContext } from "../transaction"
import type { UserPlanChangeRepository } from "../user-plan-change-repository"

import { resolveDrizzleClient } from "./transaction-runner"

export class DrizzleUserPlanChangeRepository implements UserPlanChangeRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async create(change: Omit<UserPlanChange, "id" | "createdAt" | "updatedAt">, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx).insert(userPlanChanges).values({ ...change, updatedAt: new Date() })
  }
}

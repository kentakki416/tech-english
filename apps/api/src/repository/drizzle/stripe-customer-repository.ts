import { and, DrizzleClient, eq, isNull, stripeCustomers } from "@repo/db"
import type { StripeCustomer } from "@repo/domain"

import type { TransactionReadOptions } from "../read-options"
import type { StripeCustomerRepository } from "../stripe-customer-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"

type StripeCustomerRow = typeof stripeCustomers.$inferSelect

export class DrizzleStripeCustomerRepository implements StripeCustomerRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async create(input: Pick<StripeCustomer, "stripeCustomerId" | "userId">): Promise<StripeCustomer> {
    await this._db
      .insert(stripeCustomers)
      .values({ ...input, updatedAt: new Date() })
      .onConflictDoNothing({ target: stripeCustomers.userId })
    /**
     * 同時に作られて insert が何もしなかったときも、ある行を返すため primary から読み直す
     */
    const [row] = await this._db.$primary.select().from(stripeCustomers).where(eq(stripeCustomers.userId, input.userId))
    if (!row) throw new Error(`Stripe customer was not created: userId=${input.userId}`)
    return this._convertStripeCustomerRowToDomain(row)
  }

  public async findByStripeCustomerId(stripeCustomerId: string, options?: TransactionReadOptions): Promise<StripeCustomer | null> {
    const [row] = await resolveDrizzleReader(this._db, options)
      .select()
      .from(stripeCustomers)
      .where(eq(stripeCustomers.stripeCustomerId, stripeCustomerId))
    return row ? this._convertStripeCustomerRowToDomain(row) : null
  }

  public async findByUserId(userId: number, options?: TransactionReadOptions): Promise<StripeCustomer | null> {
    const [row] = await resolveDrizzleReader(this._db, options).select().from(stripeCustomers).where(eq(stripeCustomers.userId, userId))
    return row ? this._convertStripeCustomerRowToDomain(row) : null
  }

  public async markTrialUsed(userId: number, usedAt: Date, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .update(stripeCustomers)
      .set({ trialUsedAt: usedAt, updatedAt: new Date() })
      .where(and(eq(stripeCustomers.userId, userId), isNull(stripeCustomers.trialUsedAt)))
  }

  /**
   * stripe_customers テーブルの行を domain の StripeCustomer の形に写す
   */
  private _convertStripeCustomerRowToDomain(row: StripeCustomerRow): StripeCustomer {
    return {
      id: row.id,
      stripeCustomerId: row.stripeCustomerId,
      trialUsedAt: row.trialUsedAt,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

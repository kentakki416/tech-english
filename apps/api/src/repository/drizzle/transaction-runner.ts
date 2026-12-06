import type { DrizzleClient, DrizzleTransaction } from "@repo/db"

import type { TransactionReadOptions } from "../read-options"
import type { TransactionContext, TransactionRunner } from "../transaction"

/**
 * TransactionContext は構造を持たない brand 型なので、Drizzle のトランザクションへ戻すにはここを通す。
 * `tx` が無ければ DrizzleClient を返すので、Repository はトランザクションの内外を同じコードで扱える
 */
export const resolveDrizzleClient = (
  db: DrizzleClient,
  tx?: TransactionContext,
): DrizzleClient | DrizzleTransaction =>
  (tx as unknown as DrizzleTransaction | undefined) ?? db

/**
 * tx があればそのトランザクションで、無ければ fromPrimary に従って primary か read replica で読む
 */
export const resolveDrizzleReader = (
  db: DrizzleClient,
  options?: TransactionReadOptions,
): DrizzleClient | DrizzleClient["$primary"] | DrizzleTransaction => {
  if (options?.tx) return resolveDrizzleClient(db, options.tx)
  return options?.fromPrimary ? db.$primary : db
}

export class DrizzleTransactionRunner implements TransactionRunner {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async run<T>(fn: (tx: TransactionContext) => Promise<T>): Promise<T> {
    return this._db.transaction(async (tx) =>
      fn(tx as unknown as TransactionContext))
  }
}

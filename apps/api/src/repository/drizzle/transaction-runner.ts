import type { DrizzleClient, DrizzleTransaction } from "@repo/db"

import type { TransactionReadOptions } from "../read-options"
import type { TransactionContext, TransactionRunner } from "../transaction"

/**
 * Repository のメソッドがトランザクションの中でも外でも同じコードで書けるよう、クエリを送る Drizzle の client を決める。
 * tx があればそのトランザクション、無ければ db を返す
 */
export const resolveDrizzleClient = (
  db: DrizzleClient,
  tx?: TransactionContext,
): DrizzleClient | DrizzleTransaction =>
  /**
   * TransactionContext は構造を持たない brand 型なので、中身の Drizzle のトランザクションの型に戻す
   */
  (tx as unknown as DrizzleTransaction | undefined) ?? db

/**
 * 読み取りのクエリを送る Drizzle の client を決める。tx があればそのトランザクション、無ければ fromPrimary が true なら primary、
 * それ以外は db（read replica があれば read replica に流れる）を返す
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

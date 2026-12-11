import { DrizzleClient, lt, memos } from "@repo/db"

import type { MemoRepository } from "../memo-repository"

export class DrizzleMemoRepository implements MemoRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * `memos` テーブルから、`created_at` カラムが threshold より前の行をすべて削除し、削除した件数を返す
   */
  public async deleteOlderThan(threshold: Date): Promise<number> {
    const deleteResult = await this._db.delete(memos).where(lt(memos.createdAt, threshold))
    return deleteResult.rowCount ?? 0
  }
}

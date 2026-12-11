import { desc, DrizzleClient, eq, memos } from "@repo/db"
import { Memo } from "@repo/domain"

import type { CreateMemoInput, MemoRepository, UpdateMemoInput } from "../memo-repository"

type MemoRow = typeof memos.$inferSelect

export class DrizzleMemoRepository implements MemoRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findAll(): Promise<Memo[]> {
    const rows = await this._db.select().from(memos).orderBy(desc(memos.createdAt))
    return rows.map((row) => this._convertMemoRowToDomain(row))
  }

  public async findById(id: number): Promise<Memo | null> {
    const [row] = await this._db.select().from(memos).where(eq(memos.id, id))
    if (!row) return null
    return this._convertMemoRowToDomain(row)
  }

  public async create(data: CreateMemoInput): Promise<Memo> {
    const [row] = await this._db
      .insert(memos)
      .values({
        body: data.body,
        title: data.title,
      })
      .returning()
    return this._convertMemoRowToDomain(row)
  }

  public async update(id: number, data: UpdateMemoInput): Promise<Memo> {
    const [row] = await this._db
      .update(memos)
      .set({
        body: data.body,
        title: data.title,
      })
      .where(eq(memos.id, id))
      .returning()
    if (!row) throw new Error(`Memo not found: id=${id}`)
    return this._convertMemoRowToDomain(row)
  }

  public async deleteById(id: number): Promise<void> {
    const [row] = await this._db.delete(memos).where(eq(memos.id, id)).returning({ id: memos.id })
    if (!row) throw new Error(`Memo not found: id=${id}`)
  }

  /**
   * memos テーブルの行を domain の Memo の形に写す
   */
  private _convertMemoRowToDomain(row: MemoRow): Memo {
    return {
      id: row.id,
      body: row.body,
      title: row.title,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

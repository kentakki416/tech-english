import { and, DrizzleClient, eq, inArray, isNotNull, notInArray, or, passages } from "@repo/db"

import type { CreatePassageInput, PassageRepository } from "../passage-repository"

export class DrizzlePassageRepository implements PassageRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * `passages` テーブルから、文書の draft・generating・published の行と、`generated_at` カラムのある rejected の行の見出しを、重複を除いて読む
   */
  public async findGeneratedOrGeneratingTitles(sourceDocumentId: number): Promise<string[]> {
    const rows = await this._db
      .selectDistinct({ title: passages.title })
      .from(passages)
      .where(and(
        eq(passages.sourceDocumentId, sourceDocumentId),
        or(
          inArray(passages.status, ["draft", "generating", "published"]),
          and(eq(passages.status, "rejected"), isNotNull(passages.generatedAt)),
        ),
      ))
    return rows.map((row) => row.title)
  }

  /**
   * 本文候補を `passages` テーブルに 1 回の INSERT で入れ、`content_hash` カラムが既にある行は飛ばして、入れた件数を返す。0 件なら DB に問い合わせない
   */
  public async insertIgnoringDuplicates(inputs: CreatePassageInput[]): Promise<number> {
    if (inputs.length === 0) return 0
    const rows = await this._db
      .insert(passages)
      .values(inputs)
      .onConflictDoNothing({ target: passages.contentHash })
      .returning({ id: passages.id })
    return rows.length
  }

  /**
   * 文書（sourceDocumentIds）の collected の行のうち、`content_hash` カラムが keepContentHashes に無いものを rejected にして
   * `reject_reason` カラムに reason を書き、件数を返す。keepContentHashes が空なら NOT IN を付けず、文書の collected をすべて却下する
   */
  public async rejectCollected(input: {
    keepContentHashes: string[]
    reason: string
    sourceDocumentIds: number[]
  }): Promise<number> {
    if (input.sourceDocumentIds.length === 0) return 0
    const rows = await this._db
      .update(passages)
      .set({ rejectReason: input.reason, status: "rejected" })
      .where(and(
        inArray(passages.sourceDocumentId, input.sourceDocumentIds),
        eq(passages.status, "collected"),
        ...(input.keepContentHashes.length === 0 ? [] : [notInArray(passages.contentHash, input.keepContentHashes)]),
      ))
      .returning({ id: passages.id })
    return rows.length
  }
}

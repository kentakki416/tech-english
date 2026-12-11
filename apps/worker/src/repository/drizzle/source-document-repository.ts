import { and, asc, DrizzleClient, eq, passages, sourceDocuments, sql } from "@repo/db"
import type { SourceDocument } from "@repo/domain"

import type { MarkFetchedInput, SourceDocumentRepository } from "../source-document-repository"

type SourceDocumentRow = typeof sourceDocuments.$inferSelect

export class DrizzleSourceDocumentRepository implements SourceDocumentRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * ソースの文書（`source_documents` テーブルの行）を id の昇順ですべて読む
   */
  public async findBySourceId(sourceId: number): Promise<SourceDocument[]> {
    const rows = await this._db
      .select()
      .from(sourceDocuments)
      .where(eq(sourceDocuments.sourceId, sourceId))
      .orderBy(asc(sourceDocuments.id))
    return rows.map((row) => this._convertRowToSourceDocument(row))
  }

  /**
   * ソースの文書のうち、collected の本文候補（`passages` テーブルの行）を 1 件以上持つものを id の昇順で読む
   */
  public async findWithCollectedPassages(sourceId: number): Promise<SourceDocument[]> {
    const rows = await this._db
      .select()
      .from(sourceDocuments)
      .where(and(
        eq(sourceDocuments.sourceId, sourceId),
        sql`EXISTS (SELECT 1 FROM ${passages} WHERE ${passages.sourceDocumentId} = ${sourceDocuments.id} AND ${passages.status} = 'collected')`,
      ))
      .orderBy(asc(sourceDocuments.id))
    return rows.map((row) => this._convertRowToSourceDocument(row))
  }

  /**
   * 文書を取得した結果（blob SHA・commit SHA・本文のハッシュ・抽出の版・取得した時刻・タイトル）を `source_documents` テーブルの行に書く
   */
  public async markFetched(id: number, input: MarkFetchedInput): Promise<void> {
    await this._db
      .update(sourceDocuments)
      .set({
        blobSha: input.blobSha,
        commitSha: input.commitSha,
        contentHash: input.contentHash,
        extractionVersion: input.extractionVersion,
        fetchedAt: input.fetchedAt,
        title: input.title,
      })
      .where(eq(sourceDocuments.id, id))
  }

  /**
   * `source_documents` テーブルに文書を (source_id, path) で upsert し、既存の行は `title` カラムだけ更新して、行を返す
   */
  public async upsertByPath(input: { path: string; sourceId: number; title: string | null }): Promise<SourceDocument> {
    const [row] = await this._db
      .insert(sourceDocuments)
      .values({ path: input.path, sourceId: input.sourceId, title: input.title })
      .onConflictDoUpdate({ set: { title: input.title }, target: [sourceDocuments.sourceId, sourceDocuments.path] })
      .returning()
    return this._convertRowToSourceDocument(row)
  }

  /**
   * `source_documents` テーブルの行を domain の SourceDocument に変える
   */
  private _convertRowToSourceDocument(row: SourceDocumentRow): SourceDocument {
    return {
      id: row.id,
      blobSha: row.blobSha,
      commitSha: row.commitSha,
      contentHash: row.contentHash,
      extractionVersion: row.extractionVersion,
      fetchedAt: row.fetchedAt,
      path: row.path,
      sourceId: row.sourceId,
      title: row.title,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}

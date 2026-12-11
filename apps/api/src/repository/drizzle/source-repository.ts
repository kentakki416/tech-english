import {
  and,
  asc,
  count,
  DrizzleClient,
  type DrizzleTransaction,
  eq,
  inArray,
  passages,
  readingAttempts,
  sourceCollectionRuns,
  sourceDocuments,
  sources,
  sourceTags,
  sql,
  tags,
} from "@repo/db"
import { ACTIVE_SOURCE_COLLECTION_RUN_STATUSES, isAllowedLicense, type Source, type Tag } from "@repo/domain"

import type { ReadOptions } from "../read-options"
import type {
  PassageCountRow,
  SourceCreateInput,
  SourceDeleteResult,
  SourceRepository,
  SourceCreateResult,
  SourceUpdateInput,
  SourceUpdateOptions,
  SourceUpdateResult,
  SourceWithTags,
} from "../source-repository"

import { isForeignKeyViolation, isUniqueViolation } from "./pg-error"
import { convertTagRowToDomain } from "./tag-row"

type SourceRow = typeof sources.$inferSelect

/**
 * 登録の入力から、取得方法ごとに sources テーブルに書く列の値を作る。fetch_type は含めない
 */
const buildCreateColumnValues = (input: SourceCreateInput) => {
  const common = {
    excludeGlobs: input.excludeGlobs,
    includeGlobs: input.includeGlobs,
    isEnabled: input.isEnabled,
    kind: input.kind,
    licenseSpdx: input.licenseSpdx,
    licenseUrl: input.licenseUrl,
    name: input.name,
  }
  if (input.fetchType === "github_repository") {
    return {
      ...common,
      branch: input.branch,
      repository: input.repository,
    }
  }
  return {
    ...common,
    contentSelector: input.contentSelector,
    excludeSelectors: input.excludeSelectors,
    siteUrl: input.siteUrl,
  }
}

/**
 * 編集の入力から、取得方法ごとに sources テーブルで書き換える列の値を作る。fetch_type は含めない
 */
const buildUpdateColumnValues = (input: SourceUpdateInput) => {
  const common = {
    excludeGlobs: input.excludeGlobs,
    includeGlobs: input.includeGlobs,
    name: input.name,
  }
  if (input.fetchType === "github_repository") {
    return {
      ...common,
      isEnabled: input.isEnabled,
    }
  }
  return {
    ...common,
    contentSelector: input.contentSelector,
    excludeSelectors: input.excludeSelectors,
    licenseSpdx: input.licenseSpdx,
    licenseUrl: input.licenseUrl,
  }
}

/**
 * ソースの id → そのソースのタグ（lower(name) → id の順）の Map を返す。タグの無いソースは空配列
 */
const findTagsBySourceIds = async (
  db: DrizzleClient["$primary"] | DrizzleTransaction,
  sourceIds: number[],
): Promise<Map<number, Tag[]>> => {
  const tagsBySourceId = new Map<number, Tag[]>(sourceIds.map((sourceId) => [sourceId, []]))
  if (sourceIds.length === 0) return tagsBySourceId
  /**
   * 一覧で N+1 にしないよう、1 回のクエリで全ソース分を取る
   */
  const rows = await db
    .select({ sourceId: sourceTags.sourceId, tag: tags })
    .from(sourceTags)
    .innerJoin(tags, eq(sourceTags.tagId, tags.id))
    .where(inArray(sourceTags.sourceId, sourceIds))
    .orderBy(sql`lower(${tags.name})`, asc(tags.id))
  for (const row of rows) tagsBySourceId.get(row.sourceId)?.push(convertTagRowToDomain(row.tag))
  return tagsBySourceId
}

/**
 * ソースに、そのソースのタグ（lower(name) → id の順）を付けて返す
 */
const attachTags = async (
  db: DrizzleClient["$primary"] | DrizzleTransaction,
  sourcesWithoutTags: Source[],
): Promise<SourceWithTags[]> => {
  const tagsBySourceId = await findTagsBySourceIds(db, sourcesWithoutTags.map((source) => source.id))
  return sourcesWithoutTags.map((source) => ({ ...source, tags: tagsBySourceId.get(source.id) ?? [] }))
}

/**
 * このソースの source_tags を tagIds に付け替える（消してから入れ直す）
 */
const replaceSourceTags = async (tx: DrizzleTransaction, sourceId: number, tagIds: number[]): Promise<void> => {
  await tx.delete(sourceTags).where(eq(sourceTags.sourceId, sourceId))
  if (tagIds.length === 0) return
  await tx.insert(sourceTags).values(tagIds.map((tagId) => ({ sourceId, tagId })))
}

/**
 * ソースの登録の書き込みで起きたエラーを結果にする。unique 制約違反は duplicate、外部キー制約違反は missing_tags にし、
 * どちらでもなければ throw し直す
 */
const convertWriteErrorToResult = (error: unknown): SourceCreateResult => {
  /**
   * unique 制約違反は重複の登録とみなせる。sources の unique 制約は主キーと repository / site_url だけで、
   * source_tags はこのソースの分を消してから入れ直す（tag_ids の重複は api-schema が弾く）ため
   */
  if (isUniqueViolation(error)) return { kind: "duplicate" }
  /**
   * 外部キー制約違反はタグが消されたとみなせる。sources は外部キーを持たず、
   * source_tags の source_id は同じトランザクションで作った・確かめた行を指すので、違反するのは tag_id だけのため
   */
  if (isForeignKeyViolation(error)) return { kind: "missing_tags" }
  throw error
}

export class DrizzleSourceRepository implements SourceRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countPassagesBySource(sourceId?: number, options?: ReadOptions): Promise<PassageCountRow[]> {
    return this._resolveReader(options)
      .select({ count: count(), sourceId: sourceDocuments.sourceId, status: passages.status })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .where(sourceId === undefined ? undefined : eq(sourceDocuments.sourceId, sourceId))
      .groupBy(sourceDocuments.sourceId, passages.status)
  }

  public async create(input: SourceCreateInput): Promise<SourceCreateResult> {
    try {
      const source = await this._db.transaction(async (tx) => {
        const [row] = await tx
          .insert(sources)
          .values({ ...buildCreateColumnValues(input), fetchType: input.fetchType })
          .returning()
        await replaceSourceTags(tx, row.id, input.tagIds)
        const [createdSource] = await attachTags(tx, [this._convertRowToDomain(row)])
        return createdSource
      })
      return { kind: "saved", source }
    } catch (error) {
      return convertWriteErrorToResult(error)
    }
  }

  public async deleteWithContent(id: number): Promise<SourceDeleteResult> {
    return this._db.transaction(async (tx): Promise<SourceDeleteResult> => {
      /**
       * 行をロックするのは、判定の後に収集の記録が、消している間に挑戦が作られないようにするため（INSERT は外部キーの検査で親の行のロックを待つ）
       */
      const [source] = await tx.select({ id: sources.id }).from(sources).where(eq(sources.id, id)).for("update")
      if (!source) return { kind: "not_found" }

      const [activeCollectionRun] = await tx
        .select({ id: sourceCollectionRuns.id })
        .from(sourceCollectionRuns)
        .where(and(
          eq(sourceCollectionRuns.sourceId, id),
          inArray(sourceCollectionRuns.status, ACTIVE_SOURCE_COLLECTION_RUN_STATUSES),
        ))
        .limit(1)
      if (activeCollectionRun) return { kind: "collecting" }

      const documentIdsQuery = tx.select({ id: sourceDocuments.id }).from(sourceDocuments).where(eq(sourceDocuments.sourceId, id))
      await tx.select({ id: passages.id }).from(passages).where(inArray(passages.sourceDocumentId, documentIdsQuery)).for("update")
      const passageIdsQuery = tx.select({ id: passages.id }).from(passages).where(inArray(passages.sourceDocumentId, documentIdsQuery))
      /**
       * 消す順は外部キーの RESTRICT に合わせる。回答・調べた単語は挑戦記録の、設問・用語集は問題の、source_tags・収集の記録はソースの CASCADE で消える
       */
      const deletedAttempts = await tx
        .delete(readingAttempts)
        .where(inArray(readingAttempts.passageId, passageIdsQuery))
        .returning({ id: readingAttempts.id })
      const deletedPassages = await tx
        .delete(passages)
        .where(inArray(passages.sourceDocumentId, documentIdsQuery))
        .returning({ id: passages.id })
      await tx.delete(sourceDocuments).where(eq(sourceDocuments.sourceId, id))
      await tx.delete(sources).where(eq(sources.id, id))
      return { deletedAttemptCount: deletedAttempts.length, deletedPassageCount: deletedPassages.length, kind: "deleted" }
    })
  }

  public async findAll(options?: ReadOptions): Promise<SourceWithTags[]> {
    const reader = this._resolveReader(options)
    const rows = await reader.select().from(sources).orderBy(asc(sources.id))
    return attachTags(reader, rows.map((row) => this._convertRowToDomain(row)))
  }

  public async findById(id: number, options?: ReadOptions): Promise<SourceWithTags | null> {
    const reader = this._resolveReader(options)
    const [row] = await reader.select().from(sources).where(eq(sources.id, id))
    if (!row) return null
    const [source] = await attachTags(reader, [this._convertRowToDomain(row)])
    return source
  }

  public async findByRepository(repository: string): Promise<Source | null> {
    const [row] = await this._db.select().from(sources).where(eq(sources.repository, repository))
    return row ? this._convertRowToDomain(row) : null
  }

  public async findBySiteUrl(siteUrl: string): Promise<Source | null> {
    const [row] = await this._db.select().from(sources).where(eq(sources.siteUrl, siteUrl))
    return row ? this._convertRowToDomain(row) : null
  }

  public async update(
    id: number,
    input: SourceUpdateInput,
    options: SourceUpdateOptions,
  ): Promise<SourceUpdateResult> {
    try {
      const source = await this._db.transaction(async (tx) => {
        const [updatedRow] = await tx
          .update(sources)
          .set({
            ...buildUpdateColumnValues(input),
            ...(options.shouldResetCollectedCommit ? { lastCollectedCommitSha: null } : {}),
          })
          .where(and(eq(sources.id, id), eq(sources.fetchType, input.fetchType)))
          .returning()
        if (!updatedRow) throw new Error(`Source not found: id=${id}, fetchType=${input.fetchType}`)
        await replaceSourceTags(tx, id, input.tagIds)
        const [savedSource] = await attachTags(tx, [this._convertRowToDomain(updatedRow)])
        return savedSource
      })
      return { kind: "saved", source }
    } catch (error) {
      /**
       * 外部キー制約違反はタグが消された（理由は convertWriteErrorToResult と同じ）
       */
      if (isForeignKeyViolation(error)) return { kind: "missing_tags" }
      throw error
    }
  }

  /**
   * options.fromPrimary が true なら primary の client を、そうでなければ既定の client（read replica があればそちらに流れる）を返す
   */
  private _resolveReader(options?: ReadOptions): DrizzleClient["$primary"] {
    return options?.fromPrimary ? this._db.$primary : this._db
  }

  /**
   * sources テーブルの行を、取得方法（GitHub のリポジトリ・サイト）ごとの Source にする。
   * 取得方法ごとの必須の列が NULL か、GitHub のライセンスが許可されたものでなければ throw する
   */
  private _convertRowToDomain(row: SourceRow): Source {
    const base = {
      id: row.id,
      excludeGlobs: row.excludeGlobs,
      includeGlobs: row.includeGlobs,
      isEnabled: row.isEnabled,
      kind: row.kind,
      lastCollectedAt: row.lastCollectedAt,
      licenseUrl: row.licenseUrl,
      name: row.name,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
    /**
     * 取得方法ごとの必須列は CHECK 制約で保証しているが、念のため検証する
     */
    if (row.fetchType === "github_repository") {
      const licenseSpdx = row.licenseSpdx
      if (row.repository === null || row.branch === null || !isAllowedLicense(licenseSpdx)) {
        throw new Error(`Invalid github_repository source: id=${row.id}`)
      }
      return {
        ...base,
        branch: row.branch,
        fetchType: row.fetchType,
        lastCollectedCommitSha: row.lastCollectedCommitSha,
        lastCollectedExtractionVersion: row.lastCollectedExtractionVersion,
        licenseSpdx,
        publicUrlStripPrefix: row.publicUrlStripPrefix,
        publicUrlTemplate: row.publicUrlTemplate,
        repository: row.repository,
      }
    }
    if (row.siteUrl === null) throw new Error(`Invalid website source: id=${row.id}`)
    return {
      ...base,
      contentSelector: row.contentSelector,
      excludeSelectors: row.excludeSelectors,
      fetchType: row.fetchType,
      licenseSpdx: row.licenseSpdx,
      siteUrl: row.siteUrl,
    }
  }
}

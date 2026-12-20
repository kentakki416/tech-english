import {
  and,
  asc,
  DrizzleClient,
  type DrizzleTransaction,
  eq,
  inArray,
  isNotNull,
  notExists,
  or,
  passageGlossaryEntries,
  passages,
  questions,
  readingAttempts,
  type SQL,
  sourceDocuments,
  sources,
  sourceTags,
  sql,
  tags,
} from "@repo/db"

import type {
  ExistingTransferPassage,
  PassageImportPlan,
  PassageImportStep,
  SourceImportStep,
  StoredTransferPassage,
  StoredTransferSource,
  TransferPassage,
  TransferTag,
} from "../../lib/passage-transfer"
import type { PassageTransferRepository } from "../passage-transfer-repository"

import { buildGlossaryPositionKey } from "./glossary-position-key"

type SourceRow = typeof sources.$inferSelect
type QuestionRow = typeof questions.$inferSelect
type GlossaryRow = typeof passageGlossaryEntries.$inferSelect

/**
 * 公開中の問題に当てはまる条件（状態が公開中で、公開日時・難易度・制限時間がどれも NULL でない）
 */
const PUBLISHED_PASSAGE_CONDITION = and(
  eq(passages.status, "published"),
  isNotNull(passages.publishedAt),
  isNotNull(passages.difficulty),
  isNotNull(passages.timeLimitSeconds),
)

/**
 * ソースの行から、移す列（収集の状態・有効かどうか・時刻を除く）と id を取り出す
 */
const toStoredSourceColumns = (row: SourceRow): Omit<StoredTransferSource, "tags"> => ({
  id: row.id,
  branch: row.branch,
  contentSelector: row.contentSelector,
  excludeGlobs: row.excludeGlobs,
  excludeSelectors: row.excludeSelectors,
  fetchType: row.fetchType,
  includeGlobs: row.includeGlobs,
  kind: row.kind,
  licenseSpdx: row.licenseSpdx,
  licenseUrl: row.licenseUrl,
  name: row.name,
  publicUrlStripPrefix: row.publicUrlStripPrefix,
  publicUrlTemplate: row.publicUrlTemplate,
  repository: row.repository,
  siteUrl: row.siteUrl,
})

/**
 * 用語集の行から、移す列（id・問題の id・時刻を除く）を取り出す
 */
const toTransferGlossaryEntry = (row: GlossaryRow): TransferPassage["glossary"][number] => ({
  blockIndex: row.blockIndex,
  endOffset: row.endOffset,
  lemma: row.lemma,
  meaningJa: row.meaningJa,
  noteJa: row.noteJa,
  partOfSpeech: row.partOfSpeech,
  startOffset: row.startOffset,
  surface: row.surface,
})

/**
 * 設問の行から、移す列を取り出す。語義の設問の対象は、用語集の id の代わりに同じ問題の用語集の配列の位置にする
 */
const toTransferQuestion = (row: QuestionRow, glossaryIndexById: Map<number, number>): TransferPassage["questions"][number] => ({
  choices: row.choices,
  choicesJa: row.choicesJa,
  correctChoiceIndex: row.correctChoiceIndex,
  evidenceBlockIndex: row.evidenceBlockIndex,
  evidenceQuote: row.evidenceQuote,
  explanationJa: row.explanationJa,
  orderIndex: row.orderIndex,
  prompt: row.prompt,
  promptJa: row.promptJa,
  targetGlossaryIndex: row.targetGlossaryEntryId === null ? null : glossaryIndexById.get(row.targetGlossaryEntryId) ?? null,
  type: row.type,
  verificationChoiceIndex: row.verificationChoiceIndex,
})

/**
 * 行を key ごとの配列にまとめる（行の順は保つ）
 */
const groupBy = <T>(rows: T[], getKey: (row: T) => number): Map<number, T[]> => {
  const grouped = new Map<number, T[]>()
  for (const row of rows) {
    const group = grouped.get(getKey(row))
    if (group === undefined) grouped.set(getKey(row), [row])
    else group.push(row)
  }
  return grouped
}

export class DrizzlePassageTransferRepository implements PassageTransferRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async applyImport(plan: PassageImportPlan, now: Date): Promise<void> {
    await this._db.transaction(async (tx) => {
      const tagIdByLowerName = await this._saveTags(tx, plan)
      for (const sourceStep of plan.sources) {
        const sourceId = await this._saveSource(tx, sourceStep)
        const tagIds = sourceStep.source.tags.flatMap((tag) => tagIdByLowerName.get(tag.name.toLowerCase()) ?? [])
        if (tagIds.length > 0) {
          await tx.insert(sourceTags).values(tagIds.map((tagId) => ({ sourceId, tagId }))).onConflictDoNothing()
        }
        for (const passageStep of sourceStep.passages) await this._savePassage(tx, sourceId, passageStep, now)
      }
    })
  }

  public async findPassagesByContentHash(contentHashes: string[]): Promise<ExistingTransferPassage[]> {
    if (contentHashes.length === 0) return []
    const rows = await this._db.$primary
      .select({ contentHash: passages.contentHash, id: passages.id })
      .from(passages)
      .where(inArray(passages.contentHash, contentHashes))
    if (rows.length === 0) return []

    const passageIds = rows.map((row) => row.id)
    const [attemptRows, publishedPassages] = await Promise.all([
      this._db.$primary
        .select({ passageId: readingAttempts.passageId })
        .from(readingAttempts)
        .where(inArray(readingAttempts.passageId, passageIds))
        .groupBy(readingAttempts.passageId),
      this._findPublished(inArray(passages.id, passageIds)),
    ])
    const attemptedPassageIds = new Set(attemptRows.map((row) => row.passageId))
    const publishedById = new Map(publishedPassages.map(({ id, ...published }) => [id, published]))
    return rows.map((row) => ({
      id: row.id,
      contentHash: row.contentHash,
      hasAttempts: attemptedPassageIds.has(row.id),
      published: publishedById.get(row.id) ?? null,
    }))
  }

  public async findPublishedPassages(passageIds: number[] | null): Promise<StoredTransferPassage[]> {
    return this._findPublished(passageIds === null ? undefined : inArray(passages.id, passageIds))
  }

  public async findSourcesByOrigin(origins: { repositories: string[]; siteUrls: string[] }): Promise<StoredTransferSource[]> {
    const conditions = [
      origins.repositories.length > 0 ? inArray(sources.repository, origins.repositories) : undefined,
      origins.siteUrls.length > 0 ? inArray(sources.siteUrl, origins.siteUrls) : undefined,
    ].filter((condition) => condition !== undefined)
    if (conditions.length === 0) return []
    const rows = await this._db.$primary.select().from(sources).where(or(...conditions))
    const tagsBySourceId = await this._findSourceTags(rows.map((row) => row.id))
    return rows.map((row) => ({ ...toStoredSourceColumns(row), tags: tagsBySourceId.get(row.id) ?? [] }))
  }

  public async findTagNames(names: string[]): Promise<string[]> {
    if (names.length === 0) return []
    const rows = await this._db.$primary
      .select({ name: tags.name })
      .from(tags)
      .where(inArray(sql`lower(${tags.name})`, names.map((name) => name.toLowerCase())))
    return rows.map((row) => row.name)
  }

  /**
   * 公開中の問題のうち condition に当てはまるものを、ソース・タグ・取得文書・設問・用語集と一緒に、公開日時と id の古い順に返す。
   * 用語集は位置の順、設問は表示の順に並べる（移す元と移す先で同じ並びにして、中身を比べられるようにする）
   */
  private async _findPublished(condition: SQL | undefined): Promise<StoredTransferPassage[]> {
    const rows = await this._db.$primary
      .select({ documentPath: sourceDocuments.path, documentTitle: sourceDocuments.title, passage: passages, source: sources })
      .from(passages)
      .innerJoin(sourceDocuments, eq(sourceDocuments.id, passages.sourceDocumentId))
      .innerJoin(sources, eq(sources.id, sourceDocuments.sourceId))
      .where(and(PUBLISHED_PASSAGE_CONDITION, condition))
      .orderBy(asc(passages.publishedAt), asc(passages.id))
    if (rows.length === 0) return []

    const passageIds = rows.map((row) => row.passage.id)
    const [questionRows, glossaryRows, tagsBySourceId] = await Promise.all([
      this._db.$primary
        .select()
        .from(questions)
        .where(inArray(questions.passageId, passageIds))
        .orderBy(asc(questions.passageId), asc(questions.orderIndex)),
      this._db.$primary
        .select()
        .from(passageGlossaryEntries)
        .where(inArray(passageGlossaryEntries.passageId, passageIds))
        .orderBy(
          asc(passageGlossaryEntries.passageId),
          asc(passageGlossaryEntries.blockIndex),
          asc(passageGlossaryEntries.startOffset),
          asc(passageGlossaryEntries.endOffset),
          asc(passageGlossaryEntries.id),
        ),
      this._findSourceTags([...new Set(rows.map((row) => row.source.id))]),
    ])
    const questionsByPassageId = groupBy(questionRows, (row) => row.passageId)
    const glossaryByPassageId = groupBy(glossaryRows, (row) => row.passageId)

    return rows.flatMap(({ documentPath, documentTitle, passage, source }): StoredTransferPassage[] => {
      if (passage.difficulty === null || passage.publishedAt === null || passage.timeLimitSeconds === null) return []
      const glossary = glossaryByPassageId.get(passage.id) ?? []
      const glossaryIndexById = new Map(glossary.map((entry, index) => [entry.id, index]))
      return [{
        id: passage.id,
        passage: {
          attentionReasons: passage.attentionReasons,
          blocks: passage.blocks,
          contentHash: passage.contentHash,
          difficulty: passage.difficulty,
          document: { path: documentPath, title: documentTitle },
          generatedAt: passage.generatedAt,
          generationModel: passage.generationModel,
          generationPromptVersion: passage.generationPromptVersion,
          glossary: glossary.map(toTransferGlossaryEntry),
          needsAttention: passage.needsAttention,
          publishedAt: passage.publishedAt,
          questions: (questionsByPassageId.get(passage.id) ?? []).map((row) => toTransferQuestion(row, glossaryIndexById)),
          reviewedAt: passage.reviewedAt,
          sourceCommitSha: passage.sourceCommitSha,
          sourcePath: passage.sourcePath,
          sourceRetrievedAt: passage.sourceRetrievedAt,
          timeLimitSeconds: passage.timeLimitSeconds,
          title: passage.title,
          wordCount: passage.wordCount,
        },
        source: { ...toStoredSourceColumns(source), tags: tagsBySourceId.get(source.id) ?? [] },
      }]
    })
  }

  /**
   * ソースに付いているタグ（名前と色）を、ソースの id ごとに名前の順で返す
   */
  private async _findSourceTags(sourceIds: number[]): Promise<Map<number, TransferTag[]>> {
    if (sourceIds.length === 0) return new Map()
    const rows = await this._db.$primary
      .select({ color: tags.color, name: tags.name, sourceId: sourceTags.sourceId })
      .from(sourceTags)
      .innerJoin(tags, eq(tags.id, sourceTags.tagId))
      .where(inArray(sourceTags.sourceId, sourceIds))
      .orderBy(asc(sourceTags.sourceId), asc(sql`lower(${tags.name})`))
    const tagsBySourceId = new Map<number, TransferTag[]>()
    for (const [sourceId, sourceTagRows] of groupBy(rows, (row) => row.sourceId)) {
      tagsBySourceId.set(sourceId, sourceTagRows.map(({ color, name }) => ({ color, name })))
    }
    return tagsBySourceId
  }

  /**
   * 問題 1 件を書く。足すときは移す元の公開日時で公開中として足し、置き換えるときは中身・設問・用語集を入れ直して公開し直す。
   * 取得文書は (ソース, パス) で探し、無ければ足す。そのまま・飛ばす問題は何もしない
   */
  private async _savePassage(tx: DrizzleTransaction, sourceId: number, step: PassageImportStep, now: Date): Promise<void> {
    if (step.action === "skip" || step.action === "unchanged") return
    const { document, glossary, publishedAt, questions: transferQuestions, ...passageColumns } = step.passage

    await tx
      .insert(sourceDocuments)
      .values({ path: document.path, sourceId, title: document.title })
      .onConflictDoNothing({ target: [sourceDocuments.sourceId, sourceDocuments.path] })
    const [documentRow] = await tx
      .select({ id: sourceDocuments.id })
      .from(sourceDocuments)
      .where(and(eq(sourceDocuments.sourceId, sourceId), eq(sourceDocuments.path, document.path)))
    const passageValues = { ...passageColumns, sourceDocumentId: documentRow.id, status: "published" as const }

    let passageId: number
    if (step.existingId === null) {
      const [inserted] = await tx.insert(passages).values({ ...passageValues, publishedAt }).returning({ id: passages.id })
      passageId = inserted.id
    } else {
      /**
       * 挑戦の insert は外部キーの確かめで問題の行を FOR KEY SHARE で読むので、FOR UPDATE で取ると、コミットまで新しい挑戦が入らない。
       * 取らないと、次の UPDATE で挑戦が無いと確かめた後に始まった挑戦が、消す設問に答えを書こうとして失敗する
       */
      await tx.select({ id: passages.id }).from(passages).where(eq(passages.id, step.existingId)).for("update")
      const updated = await tx
        .update(passages)
        .set({
          ...passageValues,
          generationAttemptCount: 0,
          generationError: null,
          generationStartedAt: null,
          /**
           * 公開し直した問題として扱い、読み上げの音声を作るタスクに本文が変わったかを確かめさせる
           */
          publishedAt: now,
          rejectReason: null,
        })
        .where(and(
          eq(passages.id, step.existingId),
          notExists(tx.select({ id: readingAttempts.id }).from(readingAttempts).where(eq(readingAttempts.passageId, passages.id))),
        ))
        .returning({ id: passages.id })
      if (updated.length === 0) {
        throw new Error(`passage ${step.existingId} got an attempt after the plan was made. Nothing was written; run the import again`)
      }
      passageId = step.existingId
      await tx.delete(questions).where(eq(questions.passageId, passageId))
      await tx.delete(passageGlossaryEntries).where(eq(passageGlossaryEntries.passageId, passageId))
    }

    const glossaryRows = glossary.length === 0
      ? []
      : await tx
        .insert(passageGlossaryEntries)
        .values(glossary.map((entry) => ({ ...entry, passageId })))
        .returning({
          id: passageGlossaryEntries.id,
          blockIndex: passageGlossaryEntries.blockIndex,
          endOffset: passageGlossaryEntries.endOffset,
          startOffset: passageGlossaryEntries.startOffset,
        })
    const glossaryIdByPosition = new Map(glossaryRows.map((row) => [buildGlossaryPositionKey(row), row.id]))
    await tx.insert(questions).values(transferQuestions.map(({ targetGlossaryIndex, ...question }) => {
      const targetGlossaryEntry = targetGlossaryIndex === null ? undefined : glossary[targetGlossaryIndex]
      return {
        ...question,
        passageId,
        targetGlossaryEntryId: targetGlossaryEntry
          ? glossaryIdByPosition.get(buildGlossaryPositionKey(targetGlossaryEntry)) ?? null
          : null,
      }
    }))
  }

  /**
   * ソース 1 件を書く。無ければ無効のまま足し、列が違えば書き換える。書いた（または前からある）ソースの id を返す
   */
  private async _saveSource(tx: DrizzleTransaction, step: SourceImportStep): Promise<number> {
    const { tags: sourceTagList, ...sourceColumns } = step.source
    if (step.existingId === null) {
      const [inserted] = await tx.insert(sources).values(sourceColumns).returning({ id: sources.id })
      return inserted.id
    }
    if (step.action === "update") await tx.update(sources).set(sourceColumns).where(eq(sources.id, step.existingId))
    return step.existingId
  }

  /**
   * 移す先に無いタグを足し、移すソースに付けるタグの id を、小文字にした名前ごとに返す
   */
  private async _saveTags(tx: DrizzleTransaction, plan: PassageImportPlan): Promise<Map<string, number>> {
    const lowerNames = [...new Set(plan.sources.flatMap((step) => step.source.tags.map((tag) => tag.name.toLowerCase())))]
    if (lowerNames.length === 0) return new Map()
    if (plan.newTags.length > 0) await tx.insert(tags).values(plan.newTags).onConflictDoNothing()
    const rows = await tx.select({ id: tags.id, name: tags.name }).from(tags).where(inArray(sql`lower(${tags.name})`, lowerNames))
    return new Map(rows.map((row) => [row.name.toLowerCase(), row.id]))
  }
}

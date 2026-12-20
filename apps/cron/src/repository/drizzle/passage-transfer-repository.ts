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

import {
  buildSourceOrigin,
  type ExistingTransferPassage,
  type PassageImportPlan,
  type PassageImportStep,
  type StoredTransferPassage,
  type StoredTransferSource,
  type TransferPassage,
  type TransferTag,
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
 * 書く問題（insert・replace）1 件と、その問題を入れるソースの id
 */
type PassageWrite = {
  passageStep: PassageImportStep
  sourceId: number
}

/**
 * 書いた（足した・置き換えた）問題と、その id
 */
type WrittenPassage = {
  passage: TransferPassage
  passageId: number
}

/**
 * 取得文書を (ソース, パス) で引くキーの文字列にする
 */
const buildDocumentKey = (sourceId: number, path: string): string => `${sourceId}\n${path}`

/**
 * 書く問題の取得文書の id を引く。見つからなければ throw する
 */
const getDocumentId = (documentIdByKey: Map<string, number>, { passageStep, sourceId }: PassageWrite): number => {
  const documentId = documentIdByKey.get(buildDocumentKey(sourceId, passageStep.passage.document.path))
  if (documentId === undefined) throw new Error(`source document ${passageStep.passage.document.path} was not saved`)
  return documentId
}

/**
 * 用語集の項目を、問題と位置（ブロック・開始・終わり）で引くキーの文字列にする
 */
const buildPassageGlossaryKey = (passageId: number, entry: Parameters<typeof buildGlossaryPositionKey>[0]): string =>
  `${passageId}:${buildGlossaryPositionKey(entry)}`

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
      const insertedSourceIdByOrigin = await this._insertSources(tx, plan)
      const passageWrites = plan.sources.flatMap((sourceStep): PassageWrite[] => {
        const sourceId = sourceStep.existingId ?? insertedSourceIdByOrigin.get(buildSourceOrigin(sourceStep.source))
        if (sourceId === undefined) throw new Error(`source ${sourceStep.source.name} was not saved`)
        return sourceStep.passages
          .filter((passageStep) => passageStep.action === "insert" || passageStep.action === "replace")
          .map((passageStep) => ({ passageStep, sourceId }))
      })
      if (passageWrites.length === 0) return

      const documentIdByKey = await this._saveDocuments(tx, passageWrites)
      const insertedPassages = await this._insertPassages(
        tx,
        passageWrites.filter((write) => write.passageStep.action === "insert"),
        documentIdByKey,
      )
      const replacedPassages = await this._replacePassages(
        tx,
        passageWrites.filter((write) => write.passageStep.action === "replace"),
        documentIdByKey,
        now,
      )
      await this._insertGlossaryAndQuestions(tx, [...insertedPassages, ...replacedPassages])
    })
  }

  public async findPassagesByContentHash(contentHashes: string[]): Promise<ExistingTransferPassage[]> {
    if (contentHashes.length === 0) return []
    const rows = await this._db.$primary
      .select({ contentHash: passages.contentHash, id: passages.id, publishedAt: passages.publishedAt, status: passages.status })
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
      publishedAt: row.publishedAt,
      status: row.status,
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
   * 書く問題の用語集と設問を、それぞれ 1 文で足す。語義の設問の対象は、足した用語集の id に引き直す
   */
  private async _insertGlossaryAndQuestions(tx: DrizzleTransaction, writtenPassages: WrittenPassage[]): Promise<void> {
    const glossaryValues = writtenPassages.flatMap(({ passage, passageId }) => passage.glossary.map((entry) => ({ ...entry, passageId })))
    const glossaryRows = glossaryValues.length === 0
      ? []
      : await tx
        .insert(passageGlossaryEntries)
        .values(glossaryValues)
        .returning({
          id: passageGlossaryEntries.id,
          blockIndex: passageGlossaryEntries.blockIndex,
          endOffset: passageGlossaryEntries.endOffset,
          passageId: passageGlossaryEntries.passageId,
          startOffset: passageGlossaryEntries.startOffset,
        })
    const glossaryIdByKey = new Map(glossaryRows.map((row) => [buildPassageGlossaryKey(row.passageId, row), row.id]))

    const questionValues = writtenPassages.flatMap(({ passage, passageId }) =>
      passage.questions.map(({ targetGlossaryIndex, ...question }) => {
        const targetGlossaryEntry = targetGlossaryIndex === null ? undefined : passage.glossary[targetGlossaryIndex]
        return {
          ...question,
          passageId,
          targetGlossaryEntryId: targetGlossaryEntry === undefined
            ? null
            : glossaryIdByKey.get(buildPassageGlossaryKey(passageId, targetGlossaryEntry)) ?? null,
        }
      }))
    if (questionValues.length > 0) await tx.insert(questions).values(questionValues)
  }

  /**
   * 足す問題（insert）を 1 文で、移す元の公開日時のまま公開中として足す。足した問題と、その id を返す
   */
  private async _insertPassages(
    tx: DrizzleTransaction,
    passageWrites: PassageWrite[],
    documentIdByKey: Map<string, number>,
  ): Promise<WrittenPassage[]> {
    if (passageWrites.length === 0) return []
    const insertedRows = await tx
      .insert(passages)
      .values(passageWrites.map((write) => {
        const { document, glossary, questions: transferQuestions, ...passageColumns } = write.passageStep.passage
        return { ...passageColumns, sourceDocumentId: getDocumentId(documentIdByKey, write), status: "published" as const }
      }))
      .returning({ contentHash: passages.contentHash, id: passages.id })
    const insertedIdByHash = new Map(insertedRows.map((row) => [row.contentHash, row.id]))
    return passageWrites.map(({ passageStep }) => {
      const passageId = insertedIdByHash.get(passageStep.passage.contentHash)
      if (passageId === undefined) throw new Error(`passage ${passageStep.passage.contentHash} was not inserted`)
      return { passage: passageStep.passage, passageId }
    })
  }

  /**
   * 足すソース（insert）を無効のまま 1 文で足し、付けるタグ（移す先に無いものは足す）を付ける。足したソースの id を取得元ごとに返す
   */
  private async _insertSources(tx: DrizzleTransaction, plan: PassageImportPlan): Promise<Map<string, number>> {
    const sourceSteps = plan.sources.filter((step) => step.action === "insert")
    if (sourceSteps.length === 0) return new Map()
    const insertedRows = await tx
      .insert(sources)
      .values(sourceSteps.map(({ source: { tags: sourceTagList, ...sourceColumns } }) => sourceColumns))
      .returning({ id: sources.id, fetchType: sources.fetchType, repository: sources.repository, siteUrl: sources.siteUrl })
    const insertedSourceIdByOrigin = new Map(insertedRows.map((row) => [buildSourceOrigin(row), row.id]))

    const tagIdByLowerName = await this._saveTags(tx, plan.newTags, sourceSteps.flatMap((step) => step.source.tags))
    const sourceTagValues = sourceSteps.flatMap((step) => step.source.tags.flatMap((tag) => {
      const sourceId = insertedSourceIdByOrigin.get(buildSourceOrigin(step.source))
      const tagId = tagIdByLowerName.get(tag.name.toLowerCase())
      return sourceId === undefined || tagId === undefined ? [] : [{ sourceId, tagId }]
    }))
    if (sourceTagValues.length > 0) await tx.insert(sourceTags).values(sourceTagValues).onConflictDoNothing()
    return insertedSourceIdByOrigin
  }

  /**
   * 置き換える問題（replace）を、挑戦が無いことを確かめながら 1 件ずつ中身を入れ直し、公開日時を now にして公開し直す。
   * 設問と用語集は消すだけで、入れ直さない。計画の後で挑戦が入っていたら throw する。置き換えた問題と、その id を返す
   */
  private async _replacePassages(
    tx: DrizzleTransaction,
    passageWrites: PassageWrite[],
    documentIdByKey: Map<string, number>,
    now: Date,
  ): Promise<WrittenPassage[]> {
    const replacedPassages: WrittenPassage[] = []
    /**
     * 行のロックと挑戦の確かめが 1 件ずつ要り、件数も少ない（直した問題だけ）ので、まとめずに 1 件ずつ書く
     */
    for (const write of passageWrites) {
      const passageId = write.passageStep.existingId
      if (passageId === null) throw new Error(`passage ${write.passageStep.passage.contentHash} has no row to replace`)
      const { document, glossary, publishedAt, questions: transferQuestions, ...passageColumns } = write.passageStep.passage
      /**
       * 挑戦の insert は外部キーの確かめで問題の行を FOR KEY SHARE で読むので、FOR UPDATE で取ると、コミットまで新しい挑戦が入らない。
       * 取らないと、次の UPDATE で挑戦が無いと確かめた後に始まった挑戦が、消す設問に答えを書こうとして失敗する
       */
      await tx.select({ id: passages.id }).from(passages).where(eq(passages.id, passageId)).for("update")
      const updatedRows = await tx
        .update(passages)
        .set({
          ...passageColumns,
          generationAttemptCount: 0,
          generationError: null,
          generationStartedAt: null,
          /**
           * 公開し直した問題として扱い、読み上げの音声を作るタスクに本文が変わったかを確かめさせる
           */
          publishedAt: now,
          rejectReason: null,
          sourceDocumentId: getDocumentId(documentIdByKey, write),
          status: "published",
        })
        .where(and(
          eq(passages.id, passageId),
          notExists(tx.select({ id: readingAttempts.id }).from(readingAttempts).where(eq(readingAttempts.passageId, passages.id))),
        ))
        .returning({ id: passages.id })
      if (updatedRows.length === 0) {
        throw new Error(`passage ${passageId} got an attempt after the plan was made. Nothing was written; run the import again`)
      }
      replacedPassages.push({ passage: write.passageStep.passage, passageId })
    }
    if (replacedPassages.length === 0) return []

    const replacedIds = replacedPassages.map((replaced) => replaced.passageId)
    await tx.delete(questions).where(inArray(questions.passageId, replacedIds))
    await tx.delete(passageGlossaryEntries).where(inArray(passageGlossaryEntries.passageId, replacedIds))
    return replacedPassages
  }

  /**
   * 書く問題の取得文書を (ソース, パス) で探し、無ければ 1 文で足す。取得文書の id を buildDocumentKey のキーごとに返す
   */
  private async _saveDocuments(tx: DrizzleTransaction, passageWrites: PassageWrite[]): Promise<Map<string, number>> {
    const documentValueByKey = new Map(passageWrites.map(({ passageStep: { passage }, sourceId }) => [
      buildDocumentKey(sourceId, passage.document.path),
      { path: passage.document.path, sourceId, title: passage.document.title },
    ]))
    const documentValues = [...documentValueByKey.values()]
    await tx
      .insert(sourceDocuments)
      .values(documentValues)
      .onConflictDoNothing({ target: [sourceDocuments.sourceId, sourceDocuments.path] })
    /**
     * (ソース, パス) の組で絞れないので、ソースとパスのそれぞれで絞り、余分に取れた組はキーで引かない
     */
    const documentRows = await tx
      .select({ id: sourceDocuments.id, path: sourceDocuments.path, sourceId: sourceDocuments.sourceId })
      .from(sourceDocuments)
      .where(and(
        inArray(sourceDocuments.sourceId, [...new Set(documentValues.map((document) => document.sourceId))]),
        inArray(sourceDocuments.path, [...new Set(documentValues.map((document) => document.path))]),
      ))
    return new Map(documentRows.map((row) => [buildDocumentKey(row.sourceId, row.path), row.id]))
  }

  /**
   * 移す先に無いタグ（newTags）を足し、linkedTags の id を、小文字にした名前ごとに返す
   */
  private async _saveTags(tx: DrizzleTransaction, newTags: TransferTag[], linkedTags: TransferTag[]): Promise<Map<string, number>> {
    const lowerNames = [...new Set(linkedTags.map((tag) => tag.name.toLowerCase()))]
    if (lowerNames.length === 0) return new Map()
    if (newTags.length > 0) await tx.insert(tags).values(newTags).onConflictDoNothing()
    const rows = await tx.select({ id: tags.id, name: tags.name }).from(tags).where(inArray(sql`lower(${tags.name})`, lowerNames))
    return new Map(rows.map((row) => [row.name.toLowerCase(), row.id]))
  }
}

import {
  and,
  asc,
  count,
  desc,
  DrizzleClient,
  eq,
  exists,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  notExists,
  notInArray,
  or,
  passageAudios,
  passageGlossaryEntries,
  passages,
  questions,
  readingAttempts,
  sourceDocuments,
  sources,
  sourceTags,
  sql,
  tags,
} from "@repo/db"
import { type GlossaryEntry, isAllowedLicense, type Passage, type PassageListSort, PASSAGE_STATUSES, type PassageStatus, type Question } from "@repo/domain"

import type {
  AdminPassageDetail,
  AdminPassageListItem,
  AdminPassageListQuery,
  AttemptContent,
  DraftEditContent,
  PassageCursor,
  PassageOverview,
  PassageRepository,
  PassageSource,
  PassageTransition,
  PublishedPassageFilter,
  PublishedPassageSummary,
  RestoredPassageStatus,
} from "../passage-repository"
import type { TransactionContext } from "../transaction"

import { convertPassageAudioRowToDomain } from "./passage-audio-row"
import { QUESTION_COUNT_SQL } from "./question-count"
import { resolveDrizzleClient } from "./transaction-runner"

type PassageRow = typeof passages.$inferSelect
type GlossaryEntryRow = typeof passageGlossaryEntries.$inferSelect
type QuestionRow = typeof questions.$inferSelect
type SourceRow = typeof sources.$inferSelect
type PassageOverviewRow = Pick<
  PassageRow,
  "id" | "difficulty" | "publishedAt" | "sourceCommitSha" | "sourcePath" | "sourceRetrievedAt" | "timeLimitSeconds" | "title" | "wordCount"
>
type PassageSourceRow = Pick<
  SourceRow,
  "branch" | "fetchType" | "kind" | "licenseSpdx" | "licenseUrl" | "name" | "publicUrlStripPrefix" | "publicUrlTemplate" | "repository" | "siteUrl"
> & { tags: string[] }

/**
 * 挑戦の件数（状態を問わない）。passages を FROM に持つクエリの select で使う
 */
const ATTEMPT_COUNT_SQL = sql<number>`(SELECT count(*) FROM ${readingAttempts} WHERE ${readingAttempts.passageId} = ${passages.id})`.mapWith(Number)

/**
 * ソースのタグの名前（lower(name) → id の順）。sources を FROM に持つクエリの select で使う。
 * 相関サブクエリなので、問題の行ごとに別のクエリを投げない（N+1 にならない）。text[] は pg が string[] にする
 */
const SOURCE_TAG_NAMES_SQL = sql<string[]>`ARRAY(
  SELECT ${tags.name} FROM ${sourceTags}
  INNER JOIN ${tags} ON ${tags.id} = ${sourceTags.tagId}
  WHERE ${sourceTags.sourceId} = ${sources.id}
  ORDER BY lower(${tags.name}), ${tags.id}
)`

/**
 * passages → source_documents → sources を結合したクエリで使う
 */
const PASSAGE_SOURCE_COLUMNS = {
  branch: sources.branch,
  fetchType: sources.fetchType,
  kind: sources.kind,
  licenseSpdx: sources.licenseSpdx,
  licenseUrl: sources.licenseUrl,
  name: sources.name,
  publicUrlStripPrefix: sources.publicUrlStripPrefix,
  publicUrlTemplate: sources.publicUrlTemplate,
  repository: sources.repository,
  siteUrl: sources.siteUrl,
  tags: SOURCE_TAG_NAMES_SQL,
}

/**
 * ユーザー向けの一覧・概要で読む列（blocks は読まない）。passages → source_documents → sources を結合したクエリで使う
 */
const PUBLISHED_SUMMARY_COLUMNS = {
  passage: {
    id: passages.id,
    difficulty: passages.difficulty,
    publishedAt: passages.publishedAt,
    sourceCommitSha: passages.sourceCommitSha,
    sourcePath: passages.sourcePath,
    sourceRetrievedAt: passages.sourceRetrievedAt,
    timeLimitSeconds: passages.timeLimitSeconds,
    title: passages.title,
    wordCount: passages.wordCount,
  },
  questionCount: QUESTION_COUNT_SQL,
  source: PASSAGE_SOURCE_COLUMNS,
}

/**
 * 生成待ち（collected）に戻すときに書く値。生成の記録・却下の理由・確認の記録・要確認を空にし、失敗の回数を 0 に戻す
 * （英文とタイトルは残す。和訳は blocks から別に外す）
 */
const RESET_TO_COLLECTED_VALUES = {
  attentionReasons: [],
  difficulty: null,
  generatedAt: null,
  generationAttemptCount: 0,
  generationError: null,
  generationModel: null,
  generationPromptVersion: null,
  generationStartedAt: null,
  needsAttention: false,
  rejectReason: null,
  reviewedAt: null,
  status: "collected",
  timeLimitSeconds: null,
} satisfies Partial<typeof passages.$inferInsert>

/**
 * 問題の段落（blocks）から和訳（translationJa）を外した段落を返す
 */
const removeTranslations = (blocks: PassageRow["blocks"]): PassageRow["blocks"] =>
  blocks.map(({ translationJa: _translationJa, ...block }) => block)

/**
 * passages テーブルの行を、domain の問題（Passage）に写す
 */
const convertPassageRowToDomain = (row: PassageRow): Passage => ({
  id: row.id,
  attentionReasons: row.attentionReasons,
  blocks: row.blocks,
  contentHash: row.contentHash,
  difficulty: row.difficulty,
  generatedAt: row.generatedAt,
  generationAttemptCount: row.generationAttemptCount,
  generationError: row.generationError,
  generationModel: row.generationModel,
  generationPrioritizedAt: row.generationPrioritizedAt,
  generationPromptVersion: row.generationPromptVersion,
  generationStartedAt: row.generationStartedAt,
  needsAttention: row.needsAttention,
  publishedAt: row.publishedAt,
  rejectReason: row.rejectReason,
  reviewedAt: row.reviewedAt,
  sourceCommitSha: row.sourceCommitSha,
  sourceDocumentId: row.sourceDocumentId,
  sourcePath: row.sourcePath,
  sourceRetrievedAt: row.sourceRetrievedAt,
  status: row.status,
  timeLimitSeconds: row.timeLimitSeconds,
  title: row.title,
  wordCount: row.wordCount,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/**
 * passage_glossary_entries テーブルの行を、domain の用語集の項目（GlossaryEntry）に写す
 */
const convertGlossaryEntryRowToDomain = (row: GlossaryEntryRow): GlossaryEntry => ({
  id: row.id,
  blockIndex: row.blockIndex,
  endOffset: row.endOffset,
  lemma: row.lemma,
  meaningJa: row.meaningJa,
  noteJa: row.noteJa,
  partOfSpeech: row.partOfSpeech,
  passageId: row.passageId,
  startOffset: row.startOffset,
  surface: row.surface,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/**
 * questions テーブルの行を、domain の設問（Question）に写す
 */
const convertQuestionRowToDomain = (row: QuestionRow): Question => ({
  id: row.id,
  choices: row.choices,
  choicesJa: row.choicesJa,
  correctChoiceIndex: row.correctChoiceIndex,
  evidenceBlockIndex: row.evidenceBlockIndex,
  evidenceQuote: row.evidenceQuote,
  explanationJa: row.explanationJa,
  orderIndex: row.orderIndex,
  passageId: row.passageId,
  prompt: row.prompt,
  promptJa: row.promptJa,
  targetGlossaryEntryId: row.targetGlossaryEntryId,
  type: row.type,
  verificationChoiceIndex: row.verificationChoiceIndex,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

const PUBLISHED_REQUIRED_COLUMNS = [passages.publishedAt, passages.difficulty, passages.timeLimitSeconds] as const

/**
 * 公開中の問題に当てはまる条件（状態が公開中で、公開日時・難易度・制限時間がどれも NULL でない）を作る
 */
const buildPublishedPassageCondition = () => and(
  eq(passages.status, "published"),
  /**
   * DB に CHECK 制約が無く、状態だけを公開中に変えた行が 1 つあると、変換で throw してその行を含む一覧の全体が 500 になるので、
   * 公開中なら必ずある列が NULL の行は除く
   */
  ...PUBLISHED_REQUIRED_COLUMNS.map((column) => isNotNull(column)),
)

/**
 * 並べ替えごとの並び。キーが同じ行は新しい順にし、最後の id でページの境目を 1 つに決める
 */
const PUBLISHED_ORDER_BY = {
  easiest: [asc(passages.difficulty), desc(passages.publishedAt), desc(passages.id)],
  newest: [desc(passages.publishedAt), desc(passages.id)],
  shortest: [asc(passages.wordCount), desc(passages.publishedAt), desc(passages.id)],
} as const

/**
 * PUBLISHED_ORDER_BY の並びで、cursor の行より後ろの行に当てはまる条件を作る
 */
const buildAfterCursorCondition = (sort: PassageListSort, cursor: PassageCursor) => {
  const olderCondition = or(
    lt(passages.publishedAt, cursor.publishedAt),
    and(eq(passages.publishedAt, cursor.publishedAt), lt(passages.id, cursor.id)),
  )
  if (sort === "easiest") {
    return or(gt(passages.difficulty, cursor.difficulty), and(eq(passages.difficulty, cursor.difficulty), olderCondition))
  }
  if (sort === "shortest") {
    return or(gt(passages.wordCount, cursor.wordCount), and(eq(passages.wordCount, cursor.wordCount), olderCondition))
  }
  return olderCondition
}

/**
 * 一覧用に読んだ問題の列を、公開中の問題の概要（PassageOverview）にする。公開中なら必ずある列（難易度・公開日時・制限時間）が NULL なら throw する
 */
const convertPassageOverviewRowToDomain = (row: PassageOverviewRow): PassageOverview => {
  if (row.difficulty === null || row.publishedAt === null || row.timeLimitSeconds === null) {
    throw new Error(`Invalid published passage: id=${row.id}`)
  }
  return {
    id: row.id,
    difficulty: row.difficulty,
    publishedAt: row.publishedAt,
    sourceCommitSha: row.sourceCommitSha,
    sourcePath: row.sourcePath,
    sourceRetrievedAt: row.sourceRetrievedAt,
    timeLimitSeconds: row.timeLimitSeconds,
    title: row.title,
    wordCount: row.wordCount,
  }
}

/**
 * 問題と結合して読んだソースの列を、取得方法（GitHub のリポジトリ・サイト）ごとの PassageSource にする。
 * 取得方法ごとの必須の列が NULL か、GitHub のライセンスが許可されたものでなければ throw する
 */
const convertPassageSourceRowToDomain = (row: PassageSourceRow): PassageSource => {
  const base = {
    kind: row.kind,
    licenseUrl: row.licenseUrl,
    name: row.name,
    tags: row.tags,
  }
  /**
   * 取得方法ごとの必須の列は CHECK 制約で保証しているので、NULL なら壊れた行として throw する
   */
  if (row.fetchType === "github_repository") {
    const licenseSpdx = row.licenseSpdx
    if (row.repository === null || row.branch === null || !isAllowedLicense(licenseSpdx)) {
      throw new Error(`Invalid github_repository source: name=${row.name}`)
    }
    return {
      ...base,
      branch: row.branch,
      fetchType: row.fetchType,
      licenseSpdx,
      publicUrlStripPrefix: row.publicUrlStripPrefix,
      publicUrlTemplate: row.publicUrlTemplate,
      repository: row.repository,
    }
  }
  if (row.siteUrl === null) throw new Error(`Invalid website source: name=${row.name}`)
  return { ...base, fetchType: row.fetchType, licenseSpdx: row.licenseSpdx, siteUrl: row.siteUrl }
}

/**
 * 公開中の問題の一覧の行（問題の概要・設問の数・ソース）を PublishedPassageSummary にする。公開中なら必ずある列・取得方法ごとの必須の列が NULL なら throw する
 */
const convertPublishedSummaryRowToDomain = (row: {
  passage: PassageOverviewRow
  questionCount: number
  source: PassageSourceRow
}): PublishedPassageSummary => ({
  passage: convertPassageOverviewRowToDomain(row.passage),
  questionCount: row.questionCount,
  source: convertPassageSourceRowToDomain(row.source),
})

export class DrizzlePassageRepository implements PassageRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async clearAttention(id: number): Promise<boolean> {
    const rows = await this._db
      .update(passages)
      .set({ attentionReasons: [], needsAttention: false })
      .where(eq(passages.id, id))
      .returning({ id: passages.id })
    return rows.length > 0
  }

  public async countByStatus(): Promise<Record<PassageStatus, number>> {
    const rows = await this._db
      .select({ count: count(), status: passages.status })
      .from(passages)
      .groupBy(passages.status)
    const countsByStatus = Object.fromEntries(PASSAGE_STATUSES.map((status) => [status, 0])) as Record<PassageStatus, number>
    for (const row of rows) countsByStatus[row.status] = row.count
    return countsByStatus
  }

  public async countPublished(filter: PublishedPassageFilter): Promise<number> {
    const [row] = await this._db
      .select({ count: count() })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(this._buildPublishedCondition(filter))
    return row?.count ?? 0
  }

  public async findAdminDetail(id: number): Promise<AdminPassageDetail | null> {
    /**
     * 書き込んだ直後に読んでも古い内容を返さないよう、read replica の遅延を避けて primary から読む
     */
    const primaryDb = this._db.$primary
    const [passageRow] = await primaryDb
      .select({
        attemptCount: ATTEMPT_COUNT_SQL,
        audio: passageAudios,
        passage: passages,
        sourceId: sources.id,
        sourceName: sources.name,
      })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .leftJoin(passageAudios, eq(passageAudios.passageId, passages.id))
      .where(eq(passages.id, id))
    if (!passageRow) return null

    const [glossaryRows, questionRows] = await Promise.all([
      primaryDb
        .select()
        .from(passageGlossaryEntries)
        .where(eq(passageGlossaryEntries.passageId, id))
        .orderBy(asc(passageGlossaryEntries.blockIndex), asc(passageGlossaryEntries.startOffset), asc(passageGlossaryEntries.id)),
      primaryDb.select().from(questions).where(eq(questions.passageId, id)).orderBy(asc(questions.orderIndex)),
    ])
    return {
      attemptCount: passageRow.attemptCount,
      audio: passageRow.audio ? convertPassageAudioRowToDomain(passageRow.audio) : null,
      glossary: glossaryRows.map(convertGlossaryEntryRowToDomain),
      passage: convertPassageRowToDomain(passageRow.passage),
      questions: questionRows.map(convertQuestionRowToDomain),
      source: { id: passageRow.sourceId, name: passageRow.sourceName },
    }
  }

  public async findAdminList(query: AdminPassageListQuery): Promise<AdminPassageListItem[]> {
    const isDraft = query.status === "draft"
    const rows = await this._db
      .select({
        attemptCount: ATTEMPT_COUNT_SQL,
        passage: passages,
        questionCount: QUESTION_COUNT_SQL,
        sourceId: sources.id,
        sourceName: sources.name,
      })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(
        and(
          eq(passages.status, query.status),
          query.sourceId === undefined ? undefined : eq(sources.id, query.sourceId),
          query.needsAttention === undefined ? undefined : eq(passages.needsAttention, query.needsAttention),
          this._buildCursorCondition(query),
        ),
      )
      .orderBy(
        ...(isDraft
          ? [desc(passages.needsAttention), asc(passages.updatedAt), asc(passages.id)]
          : [desc(passages.updatedAt), desc(passages.id)]),
      )
      .limit(query.limit + 1)
    return rows.map((row) => ({
      attemptCount: row.attemptCount,
      passage: convertPassageRowToDomain(row.passage),
      questionCount: row.questionCount,
      source: { id: row.sourceId, name: row.sourceName },
    }))
  }

  public async findAttemptContentById(passageId: number): Promise<AttemptContent | null> {
    const [passageRow] = await this._db
      .select({ isPublished: sql<boolean>`${buildPublishedPassageCondition()}`, passage: passages, source: PASSAGE_SOURCE_COLUMNS })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(eq(passages.id, passageId))
    if (!passageRow) return null

    const [glossaryRows, questionRows] = await Promise.all([
      this._db
        .select()
        .from(passageGlossaryEntries)
        .where(eq(passageGlossaryEntries.passageId, passageId))
        .orderBy(asc(passageGlossaryEntries.blockIndex), asc(passageGlossaryEntries.startOffset), asc(passageGlossaryEntries.id)),
      this._db.select().from(questions).where(eq(questions.passageId, passageId)).orderBy(asc(questions.orderIndex)),
    ])
    return {
      glossary: glossaryRows.map(convertGlossaryEntryRowToDomain),
      isPublished: passageRow.isPublished,
      passage: convertPassageRowToDomain(passageRow.passage),
      questions: questionRows.map(convertQuestionRowToDomain),
      source: convertPassageSourceRowToDomain(passageRow.source),
    }
  }

  public async findPublishedById(id: number): Promise<PublishedPassageSummary | null> {
    const [row] = await this._db
      .select(PUBLISHED_SUMMARY_COLUMNS)
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(and(eq(passages.id, id), buildPublishedPassageCondition()))
    return row ? convertPublishedSummaryRowToDomain(row) : null
  }

  public async findPublishedIds(filter: PublishedPassageFilter): Promise<number[]> {
    const rows = await this._db
      .select({ id: passages.id })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(this._buildPublishedCondition(filter))
      .orderBy(asc(passages.id))
    return rows.map((row) => row.id)
  }

  public async findPublishedPage(
    filter: PublishedPassageFilter,
    page: { cursor: PassageCursor | null; limit: number; sort: PassageListSort },
  ): Promise<PublishedPassageSummary[]> {
    const { cursor, sort } = page
    const rows = await this._db
      .select(PUBLISHED_SUMMARY_COLUMNS)
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(and(this._buildPublishedCondition(filter), cursor ? buildAfterCursorCondition(sort, cursor) : undefined))
      .orderBy(...PUBLISHED_ORDER_BY[sort])
      .limit(page.limit)
    return rows.map(convertPublishedSummaryRowToDomain)
  }

  public async findIncompletePublishedIds(limit: number): Promise<number[]> {
    const rows = await this._db
      .select({ id: passages.id })
      .from(passages)
      .where(
        and(
          eq(passages.status, "published"),
          or(...PUBLISHED_REQUIRED_COLUMNS.map((column) => isNull(column))),
        ),
      )
      .orderBy(asc(passages.id))
      .limit(limit)
    return rows.map((row) => row.id)
  }

  public async findPublishedTags(): Promise<string[]> {
    /**
     * tags を FROM にするので、タグ 1 行につき 1 回しか出ない（DISTINCT は要らない）
     */
    const rows = await this._db
      .select({ name: tags.name })
      .from(tags)
      .where(
        exists(
          this._db
            .select({ id: passages.id })
            .from(passages)
            .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
            .innerJoin(sourceTags, eq(sourceTags.sourceId, sourceDocuments.sourceId))
            .where(and(eq(sourceTags.tagId, tags.id), buildPublishedPassageCondition())),
        ),
      )
      .orderBy(sql`lower(${tags.name})`, asc(tags.id))
    return rows.map((row) => row.name)
  }

  public async findRandomPublishedId(filter: PublishedPassageFilter): Promise<number | null> {
    const [row] = await this._db
      .select({ id: passages.id })
      .from(passages)
      .innerJoin(sourceDocuments, eq(passages.sourceDocumentId, sourceDocuments.id))
      .innerJoin(sources, eq(sourceDocuments.sourceId, sources.id))
      .where(this._buildPublishedCondition(filter))
      .orderBy(sql`random()`)
      .limit(1)
    return row?.id ?? null
  }

  public async resetForRegeneration(id: number, from: PassageStatus[]): Promise<boolean> {
    return this._db.transaction(async (tx) => {
      const [lockedPassage] = await tx
        .select({ blocks: passages.blocks })
        .from(passages)
        .where(
          and(
            eq(passages.id, id),
            inArray(passages.status, from),
            notExists(tx.select({ id: readingAttempts.id }).from(readingAttempts).where(eq(readingAttempts.passageId, passages.id))),
          ),
        )
        /**
         * 挑戦の insert は FK で同じ行の FOR KEY SHARE を取るので、ここで FOR UPDATE すると同時に始まった挑戦と直列になる
         */
        .for("update")
      if (!lockedPassage) return false

      await tx.delete(questions).where(eq(questions.passageId, id))
      await tx.delete(passageGlossaryEntries).where(eq(passageGlossaryEntries.passageId, id))
      await tx
        .update(passages)
        .set({ ...RESET_TO_COLLECTED_VALUES, blocks: removeTranslations(lockedPassage.blocks) })
        .where(eq(passages.id, id))
      return true
    })
  }

  public async restoreRejected(id: number): Promise<RestoredPassageStatus | null> {
    return this._db.transaction(async (tx) => {
      const [lockedPassage] = await tx
        .select({ blocks: passages.blocks })
        .from(passages)
        .where(and(eq(passages.id, id), eq(passages.status, "rejected")))
        /**
         * 再生成の resetForRegeneration も同じ行を FOR UPDATE するので、設問の有無の確認と書き込みの間に設問が消されない
         */
        .for("update")
      if (!lockedPassage) return null

      const [question] = await tx.select({ id: questions.id }).from(questions).where(eq(questions.passageId, id)).limit(1)
      if (question) {
        await tx.update(passages).set({ rejectReason: null, status: "draft" }).where(eq(passages.id, id))
        return "draft"
      }

      /**
       * collected に戻すときは resetForRegeneration と同じ状態にする（用語集が残っていれば消し、和訳を外す）
       */
      await tx.delete(passageGlossaryEntries).where(eq(passageGlossaryEntries.passageId, id))
      await tx
        .update(passages)
        .set({ ...RESET_TO_COLLECTED_VALUES, blocks: removeTranslations(lockedPassage.blocks) })
        .where(eq(passages.id, id))
      return "collected"
    })
  }

  public async transitionStatus(id: number, transition: PassageTransition, tx?: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .update(passages)
      .set({
        ...(transition.publishedAt === undefined ? {} : { publishedAt: transition.publishedAt }),
        ...(transition.rejectReason === undefined ? {} : { rejectReason: transition.rejectReason }),
        ...(transition.reviewedAt === undefined ? {} : { reviewedAt: transition.reviewedAt }),
        status: transition.to,
      })
      .where(and(eq(passages.id, id), inArray(passages.status, transition.from)))
      .returning({ id: passages.id })
    return rows.length > 0
  }

  public async updateDraftContent(id: number, content: DraftEditContent): Promise<boolean> {
    return this._db.transaction(async (tx) => {
      const updatedPassageRows = await tx
        .update(passages)
        .set({
          blocks: content.blocks,
          difficulty: content.difficulty,
          timeLimitSeconds: content.timeLimitSeconds,
          title: content.title,
        })
        .where(and(eq(passages.id, id), eq(passages.status, "draft")))
        .returning({ id: passages.id })
      if (updatedPassageRows.length === 0) return false

      const keptGlossaryIds = content.glossary.flatMap((entry) => (entry.id === null ? [] : [entry.id]))
      await tx
        .delete(passageGlossaryEntries)
        .where(and(eq(passageGlossaryEntries.passageId, id), notInArray(passageGlossaryEntries.id, keptGlossaryIds)))
      /**
       * 設問の targetGlossaryIndex を id に変えるための、リクエストの用語集の index → id。
       * 新規の行は RETURNING の順序に頼らず id を対応づけるため 1 件ずつ insert する
       */
      const glossaryIds: number[] = []
      for (const { id: entryId, ...glossaryValues } of content.glossary) {
        if (entryId === null) {
          const [insertedEntry] = await tx
            .insert(passageGlossaryEntries)
            .values({ ...glossaryValues, passageId: id })
            .returning({ id: passageGlossaryEntries.id })
          glossaryIds.push(insertedEntry.id)
          continue
        }
        const updatedGlossaryRows = await tx
          .update(passageGlossaryEntries)
          .set(glossaryValues)
          .where(and(eq(passageGlossaryEntries.id, entryId), eq(passageGlossaryEntries.passageId, id)))
          .returning({ id: passageGlossaryEntries.id })
        if (updatedGlossaryRows.length === 0) throw new Error(`Glossary entry not found: passageId=${id}, id=${entryId}`)
        glossaryIds.push(entryId)
      }

      const keptQuestionIds = content.questions.flatMap((question) => (question.id === null ? [] : [question.id]))
      await tx.delete(questions).where(and(eq(questions.passageId, id), notInArray(questions.id, keptQuestionIds)))
      /**
       * 残す行の order_index を -(order_index + 1) に退避してから最終値で更新し、(passage_id, order_index) の unique 違反を避ける
       */
      if (keptQuestionIds.length > 0) {
        await tx
          .update(questions)
          .set({ orderIndex: sql`-(${questions.orderIndex} + 1)` })
          .where(and(eq(questions.passageId, id), inArray(questions.id, keptQuestionIds)))
      }
      for (const { id: questionId, targetGlossaryIndex, ...questionValues } of content.questions) {
        const targetGlossaryEntryId = targetGlossaryIndex === null ? null : glossaryIds[targetGlossaryIndex] ?? null
        if (questionId === null) {
          await tx.insert(questions).values({ ...questionValues, passageId: id, targetGlossaryEntryId })
          continue
        }
        const updatedQuestionRows = await tx
          .update(questions)
          .set({ ...questionValues, targetGlossaryEntryId })
          .where(and(eq(questions.id, questionId), eq(questions.passageId, id)))
          .returning({ id: questions.id })
        if (updatedQuestionRows.length === 0) throw new Error(`Question not found: passageId=${id}, id=${questionId}`)
      }
      return true
    })
  }

  /**
   * 公開中の問題を filter（難易度・タグ・提出済みを除くユーザー）で絞る条件を作る。
   * sources.id を参照するので、passages → source_documents → sources を結合したクエリの where に渡す
   */
  private _buildPublishedCondition(filter: PublishedPassageFilter) {
    const { unattemptedByUserId } = filter
    return and(
      buildPublishedPassageCondition(),
      filter.difficulties.length === 0 ? undefined : inArray(passages.difficulty, filter.difficulties),
      /**
       * ソースにどれかのタグ（名前の完全一致）が付いていれば当てはまる
       */
      filter.tags.length === 0
        ? undefined
        : exists(
          this._db
            .select({ tagId: sourceTags.tagId })
            .from(sourceTags)
            .innerJoin(tags, eq(sourceTags.tagId, tags.id))
            .where(and(eq(sourceTags.sourceId, sources.id), inArray(tags.name, filter.tags))),
        ),
      unattemptedByUserId === null
        ? undefined
        : notExists(
          this._db
            .select({ id: readingAttempts.id })
            .from(readingAttempts)
            .where(
              and(
                eq(readingAttempts.passageId, passages.id),
                eq(readingAttempts.userId, unattemptedByUserId),
                eq(readingAttempts.status, "submitted"),
              ),
            ),
        ),
    )
  }

  /**
   * admin の問題一覧で cursor の行より後ろに当たる条件を作る。並びは draft なら needs_attention DESC → updated_at ASC → id ASC、
   * それ以外は updated_at DESC → id DESC。cursor が無ければ undefined（絞らない）
   */
  private _buildCursorCondition(query: AdminPassageListQuery) {
    const { cursor } = query
    if (!cursor) return undefined
    if (query.status !== "draft") {
      return or(
        lt(passages.updatedAt, cursor.updatedAt),
        and(eq(passages.updatedAt, cursor.updatedAt), lt(passages.id, cursor.id)),
      )
    }
    const isAfterInSameGroup = or(
      gt(passages.updatedAt, cursor.updatedAt),
      and(eq(passages.updatedAt, cursor.updatedAt), gt(passages.id, cursor.id)),
    )
    /**
     * needs_attention は DESC なので、要確認の行の後ろには要確認でない行がすべて続く
     */
    return cursor.needsAttention
      ? or(eq(passages.needsAttention, false), and(eq(passages.needsAttention, true), isAfterInSameGroup))
      : and(eq(passages.needsAttention, false), isAfterInSameGroup)
  }
}

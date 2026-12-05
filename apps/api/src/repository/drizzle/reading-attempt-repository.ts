import {
  and,
  asc,
  attemptAnswers,
  attemptWordLookups,
  countDistinct,
  dictionaryEntries,
  DrizzleClient,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  notExists,
  or,
  passageGlossaryEntries,
  passages,
  questions,
  readingAttempts,
  type SQL,
  sql,
} from "@repo/db"
import type { AttemptAnswer, AttemptWordLookup, ReadingAttempt } from "@repo/domain"

import type { ReadOptions } from "../read-options"
import type {
  AliveInProgressAttempt,
  CreateReadingAttemptInput,
  InsertAttemptAnswerInput,
  InsertAttemptWordLookupInput,
  PassageAttemptSummary,
  ReadingAttemptRepository,
  SubmitReadingAttemptInput,
  WordLookupWithMeaning,
} from "../reading-attempt-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"
import { convertInstantToUtcTimestamp } from "./utc-timestamp"

type ReadingAttemptRow = typeof readingAttempts.$inferSelect
type AttemptAnswerRow = typeof attemptAnswers.$inferSelect
type AttemptWordLookupRow = typeof attemptWordLookups.$inferSelect

const convertReadingAttemptRowToDomain = (row: ReadingAttemptRow): ReadingAttempt => ({
  id: row.id,
  correctCount: row.correctCount,
  elapsedSeconds: row.elapsedSeconds,
  isOvertime: row.isOvertime,
  listenedBlockCount: row.listenedBlockCount,
  passageId: row.passageId,
  questionCount: row.questionCount,
  startedAt: row.startedAt,
  status: row.status,
  studyDate: row.studyDate,
  submittedAt: row.submittedAt,
  timeLimitSeconds: row.timeLimitSeconds,
  translatedBlockCount: row.translatedBlockCount,
  translatedQuestionCount: row.translatedQuestionCount,
  userId: row.userId,
  wordLookupCount: row.wordLookupCount,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

const convertAttemptAnswerRowToDomain = (row: AttemptAnswerRow): AttemptAnswer => ({
  id: row.id,
  attemptId: row.attemptId,
  isCorrect: row.isCorrect,
  questionId: row.questionId,
  selectedChoiceIndex: row.selectedChoiceIndex,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

const convertAttemptWordLookupRowToDomain = (row: AttemptWordLookupRow): AttemptWordLookup => ({
  id: row.id,
  attemptId: row.attemptId,
  glossaryEntryId: row.glossaryEntryId,
  lemma: row.lemma,
  passageId: row.passageId,
  source: row.source,
  surface: row.surface,
  userId: row.userId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

/**
 * 期限内の挑戦中の条件（日時は列の型で変換させるため、生の SQL に Date を埋め込まない）
 */
const buildAliveInProgressCondition = (aliveSince: Date) =>
  and(eq(readingAttempts.status, "in_progress"), gt(readingAttempts.startedAt, aliveSince))

const UTC_OFFSET_PATTERN = /^[+-]\d{2}:\d{2}$/

/**
 * AT TIME ZONE に渡すタイムゾーン。ユーザーのタイムゾーンは Intl が受ける名前で保存していて、ほかの機能は今日を Intl で求める。
 * Postgres は Intl の別名を知らない（AET）か別の地域として読み（IST はイスラエル）、`+09:00` の文字列は POSIX の符号（西が正）で読むので、
 * 名前は Intl の正規の名前に、オフセットは interval（東が正）にして、Intl と同じ地域・向きにそろえる
 */
const toPostgresTimeZone = (timeZone: string): SQL => {
  /**
   * Intl は +0900・+09 も受けて +09:00 にするので、正規の名前にしてからオフセットかを見る。Node 20 の Intl はオフセットを受けないので、オフセットの形はそのまま使う
   */
  const resolved = UTC_OFFSET_PATTERN.test(timeZone) ? timeZone : new Intl.DateTimeFormat("en-US", { timeZone }).resolvedOptions().timeZone
  return UTC_OFFSET_PATTERN.test(resolved) ? sql`${resolved}::interval` : sql`${resolved}`
}

/**
 * その地域の date の始まり（最初の 0 時）を UTC の timestamp without time zone にする。
 * 0 時が 2 回ある日（America/Havana の 2025-11-02）は Postgres が 0 時を後の方で読むので、前の日の 23 時の 1 時間後にする
 */
const convertLocalStartOfDayToUtc = (date: SQL, zone: SQL): SQL =>
  sql`((((${date})::timestamp - interval '1 hour') AT TIME ZONE ${zone}) + interval '1 hour') AT TIME ZONE 'UTC'`

/**
 * now を timeZone の地域で見た日の始まりと次の日の始まりを、started_at と同じ UTC の timestamp without time zone で返す。
 * 境目は Postgres の AT TIME ZONE で求める（夏時間の日も 1 日の長さがずれない）
 */
const buildLocalDayRange = (now: Date, timeZone: string): { end: SQL, start: SQL } => {
  const zone = toPostgresTimeZone(timeZone)
  const localDate = sql`((${convertInstantToUtcTimestamp(now)} AT TIME ZONE 'UTC') AT TIME ZONE ${zone})::date`
  return {
    end: convertLocalStartOfDayToUtc(sql`${localDate} + 1`, zone),
    start: convertLocalStartOfDayToUtc(localDate, zone),
  }
}

export class DrizzleReadingAttemptRepository implements ReadingAttemptRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countNewPassagesStartedOn(
    userId: number,
    today: { now: Date, timeZone: string },
    options?: ReadOptions,
  ): Promise<number> {
    const day = buildLocalDayRange(today.now, today.timeZone)
    /**
     * notExists は渡した SQL を括弧で包まないので、括弧を付ける
     */
    const previousAttemptQuery = sql`(
      SELECT 1 FROM ${readingAttempts} AS previous_attempts
      WHERE previous_attempts.user_id = ${readingAttempts.userId}
        AND previous_attempts.passage_id = ${readingAttempts.passageId}
        AND previous_attempts.started_at < ${day.start}
    )`
    const [row] = await this._resolveReader(options)
      .select({ count: countDistinct(readingAttempts.passageId) })
      .from(readingAttempts)
      .where(
        and(
          eq(readingAttempts.userId, userId),
          gte(readingAttempts.startedAt, day.start),
          lt(readingAttempts.startedAt, day.end),
          notExists(previousAttemptQuery),
        ),
      )
    return row?.count ?? 0
  }

  /**
   * 部分 unique index（(user_id, passage_id) WHERE status = 'in_progress'）を ON CONFLICT の対象にするため、index と同じ条件を付ける
   */
  public async createInProgress(input: CreateReadingAttemptInput): Promise<ReadingAttempt | null> {
    const [row] = await this._db
      .insert(readingAttempts)
      .values({
        passageId: input.passageId,
        startedAt: input.startedAt,
        status: "in_progress",
        timeLimitSeconds: input.timeLimitSeconds,
        userId: input.userId,
      })
      .onConflictDoNothing({ target: [readingAttempts.userId, readingAttempts.passageId], where: sql`status = 'in_progress'` })
      .returning()
    return row ? convertReadingAttemptRowToDomain(row) : null
  }

  public async expireStale(userId: number, aliveSince: Date): Promise<number> {
    const rows = await this._db
      .update(readingAttempts)
      .set({ status: "expired" })
      .where(
        and(
          eq(readingAttempts.userId, userId),
          eq(readingAttempts.status, "in_progress"),
          lte(readingAttempts.startedAt, aliveSince),
        ),
      )
      .returning({ id: readingAttempts.id })
    return rows.length
  }

  public async findAliveInProgress(
    userId: number,
    passageId: number,
    aliveSince: Date,
    options?: ReadOptions,
  ): Promise<ReadingAttempt | null> {
    const [row] = await this._resolveReader(options)
      .select()
      .from(readingAttempts)
      .where(
        and(
          eq(readingAttempts.userId, userId),
          eq(readingAttempts.passageId, passageId),
          buildAliveInProgressCondition(aliveSince),
        ),
      )
    return row ? convertReadingAttemptRowToDomain(row) : null
  }

  public async findAliveInProgressByUser(userId: number, aliveSince: Date): Promise<AliveInProgressAttempt[]> {
    return this._db
      .select({
        id: readingAttempts.id,
        passageId: readingAttempts.passageId,
        passageTitle: passages.title,
        questionCount: sql<number>`(SELECT count(*) FROM ${questions} WHERE ${questions.passageId} = ${passages.id})`.mapWith(Number),
        startedAt: readingAttempts.startedAt,
      })
      .from(readingAttempts)
      .innerJoin(passages, eq(passages.id, readingAttempts.passageId))
      .where(
        and(
          eq(readingAttempts.userId, userId),
          buildAliveInProgressCondition(aliveSince),
          /**
           * 挑戦の取得は難易度の無い問題で throw するので、再開しても解答の画面を開けない挑戦は返さない
           */
          isNotNull(passages.difficulty),
        ),
      )
      .orderBy(asc(readingAttempts.startedAt), asc(readingAttempts.id))
  }

  public async findAnswersByAttemptId(attemptId: number, options?: ReadOptions): Promise<AttemptAnswer[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attemptId))
      .orderBy(asc(attemptAnswers.id))
    return rows.map(convertAttemptAnswerRowToDomain)
  }

  public async findByIdForUser(id: number, userId: number, options?: ReadOptions): Promise<ReadingAttempt | null> {
    const [row] = await this._resolveReader(options)
      .select()
      .from(readingAttempts)
      .where(and(eq(readingAttempts.id, id), eq(readingAttempts.userId, userId)))
    return row ? convertReadingAttemptRowToDomain(row) : null
  }

  /**
   * 意味の出どころは source で決まるので、用語集・辞書の join にそれぞれ source の条件を付ける
   */
  public async findWordLookupsWithMeaning(attemptId: number, options?: ReadOptions): Promise<WordLookupWithMeaning[]> {
    const rows = await this._resolveReader(options)
      .select({
        dictionaryMeaningJa: dictionaryEntries.meaningJa,
        glossaryMeaningJa: passageGlossaryEntries.meaningJa,
        lookup: attemptWordLookups,
      })
      .from(attemptWordLookups)
      .leftJoin(
        passageGlossaryEntries,
        and(eq(attemptWordLookups.source, "glossary"), eq(passageGlossaryEntries.id, attemptWordLookups.glossaryEntryId)),
      )
      .leftJoin(
        dictionaryEntries,
        and(eq(attemptWordLookups.source, "dictionary"), eq(dictionaryEntries.headword, attemptWordLookups.lemma)),
      )
      .where(eq(attemptWordLookups.attemptId, attemptId))
      .orderBy(asc(attemptWordLookups.id))
    return rows.map((row) => ({
      ...convertAttemptWordLookupRowToDomain(row.lookup),
      meaningJa: row.lookup.source === "glossary" ? row.glossaryMeaningJa : row.dictionaryMeaningJa,
    }))
  }

  public async insertAnswers(answers: InsertAttemptAnswerInput[], tx?: TransactionContext): Promise<void> {
    if (answers.length === 0) return
    const client = resolveDrizzleClient(this._db, tx)
    await client.insert(attemptAnswers).values(
      answers.map((answer) => ({
        attemptId: answer.attemptId,
        isCorrect: answer.isCorrect,
        questionId: answer.questionId,
        selectedChoiceIndex: answer.selectedChoiceIndex,
      })),
    )
  }

  public async insertWordLookups(lookups: InsertAttemptWordLookupInput[], tx?: TransactionContext): Promise<void> {
    if (lookups.length === 0) return
    const client = resolveDrizzleClient(this._db, tx)
    await client.insert(attemptWordLookups).values(
      lookups.map((lookup) => ({
        attemptId: lookup.attemptId,
        glossaryEntryId: lookup.glossaryEntryId,
        lemma: lookup.lemma,
        passageId: lookup.passageId,
        source: lookup.source,
        surface: lookup.surface,
        userId: lookup.userId,
      })),
    )
  }

  public async markSubmitted(input: SubmitReadingAttemptInput, tx?: TransactionContext): Promise<ReadingAttempt | null> {
    const client = resolveDrizzleClient(this._db, tx)
    const [row] = await client
      .update(readingAttempts)
      .set({
        correctCount: input.correctCount,
        elapsedSeconds: input.elapsedSeconds,
        isOvertime: input.isOvertime,
        listenedBlockCount: input.listenedBlockCount,
        questionCount: input.questionCount,
        status: "submitted",
        studyDate: input.studyDate,
        submittedAt: input.submittedAt,
        translatedBlockCount: input.translatedBlockCount,
        translatedQuestionCount: input.translatedQuestionCount,
        wordLookupCount: input.wordLookupCount,
      })
      .where(and(eq(readingAttempts.id, input.attemptId), eq(readingAttempts.status, "in_progress")))
      .returning()
    return row ? convertReadingAttemptRowToDomain(row) : null
  }

  public async summarizeByPassageIds(userId: number, passageIds: number[], aliveSince: Date): Promise<PassageAttemptSummary[]> {
    if (passageIds.length === 0) return []
    const isSubmitted = eq(readingAttempts.status, "submitted")
    const isAliveInProgress = buildAliveInProgressCondition(aliveSince)
    const rows = await this._db
      .select({
        attemptCount: sql<number>`count(*) FILTER (WHERE ${isSubmitted})`.mapWith(Number),
        bestCorrectCount: sql<number | null>`max(${readingAttempts.correctCount}) FILTER (WHERE ${isSubmitted})`.mapWith(Number),
        inProgressAttemptId: sql<number | null>`max(${readingAttempts.id}) FILTER (WHERE ${isAliveInProgress})`.mapWith(Number),
        passageId: readingAttempts.passageId,
      })
      .from(readingAttempts)
      .where(
        and(
          eq(readingAttempts.userId, userId),
          inArray(readingAttempts.passageId, passageIds),
          or(isSubmitted, isAliveInProgress),
        ),
      )
      .groupBy(readingAttempts.passageId)
      .orderBy(asc(readingAttempts.passageId))
    return rows
  }

  private _resolveReader(options?: ReadOptions): DrizzleClient["$primary"] {
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}

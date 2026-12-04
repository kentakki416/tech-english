import {
  and,
  asc,
  count,
  DrizzleClient,
  eq,
  gt,
  inArray,
  isNull,
  learningPathCompletions,
  readingAttempts,
  vocabularyReviews,
} from "@repo/db"

import type {
  InsertLearningPathCompletionInput,
  LearningPathCompletion,
  LearningPathCompletionWithPassage,
  LearningPathReadOptions,
  LearningPathRepository,
} from "../learning-path-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

type LearningPathCompletionRow = typeof learningPathCompletions.$inferSelect

const convertCompletionRowToDomain = (row: LearningPathCompletionRow): LearningPathCompletion => ({
  id: row.id,
  celebratedAt: row.celebratedAt,
  completedAt: row.completedAt,
  readingAttemptId: row.readingAttemptId,
  tileKey: row.tileKey,
  tileKind: row.tileKind,
  vocabularyReviewId: row.vocabularyReviewId,
})

export class DrizzleLearningPathRepository implements LearningPathRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countVocabularyReviewsSince(
    userId: number,
    range: { since: Date | null; studyDate: string },
    tx: TransactionContext,
  ): Promise<number> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ reviewCount: count() })
      .from(vocabularyReviews)
      .where(
        and(
          eq(vocabularyReviews.userId, userId),
          range.since === null ? eq(vocabularyReviews.studyDate, range.studyDate) : gt(vocabularyReviews.createdAt, range.since),
        ),
      )
    return row.reviewCount
  }

  public async findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletionWithPassage[]> {
    const rows = await this._resolveReader(options)
      .select({ completion: learningPathCompletions, passageId: readingAttempts.passageId })
      .from(learningPathCompletions)
      .leftJoin(readingAttempts, eq(readingAttempts.id, learningPathCompletions.readingAttemptId))
      .where(eq(learningPathCompletions.userId, userId))
      .orderBy(asc(learningPathCompletions.completedAt), asc(learningPathCompletions.id))
    return rows.map((row) => ({ ...convertCompletionRowToDomain(row.completion), passageId: row.passageId }))
  }

  public async findVocabularyReviewId(userId: number, clientReviewId: string, tx: TransactionContext): Promise<number | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ id: vocabularyReviews.id })
      .from(vocabularyReviews)
      .where(and(eq(vocabularyReviews.userId, userId), eq(vocabularyReviews.clientReviewId, clientReviewId)))
    return row?.id ?? null
  }

  public async insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]> {
    if (inputs.length === 0) return []
    const rows = await resolveDrizzleClient(this._db, tx)
      .insert(learningPathCompletions)
      .values(inputs)
      .onConflictDoNothing()
      .returning()
    return rows.map(convertCompletionRowToDomain)
  }

  public async markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]> {
    if (tileKeys.length === 0) return []
    const rows = await this._db
      .update(learningPathCompletions)
      .set({ celebratedAt })
      .where(
        and(
          eq(learningPathCompletions.userId, userId),
          inArray(learningPathCompletions.tileKey, tileKeys),
          isNull(learningPathCompletions.celebratedAt),
        ),
      )
      .returning()
    return rows.map(convertCompletionRowToDomain)
  }

  private _resolveReader(options?: LearningPathReadOptions) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}

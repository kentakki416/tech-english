import { and, asc, DrizzleClient, eq, inArray, isNull, learningPathCompletions } from "@repo/db"
import type { LearningPathCompletion } from "@repo/domain"

import type {
  InsertLearningPathCompletionInput,
  LearningPathReadOptions,
  LearningPathRepository,
} from "../learning-path-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"

type LearningPathCompletionRow = typeof learningPathCompletions.$inferSelect

/**
 * learning_path_completions テーブルの行を domain の LearningPathCompletion の形に写す
 */
const convertCompletionRowToDomain = (row: LearningPathCompletionRow): LearningPathCompletion => ({
  id: row.id,
  celebratedAt: row.celebratedAt,
  completedAt: row.completedAt,
  grammarActivityId: row.grammarActivityId,
  tileKey: row.tileKey,
  tileKind: row.tileKind,
  userId: row.userId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

export class DrizzleLearningPathRepository implements LearningPathRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletion[]> {
    const rows = await resolveDrizzleReader(this._db, options)
      .select()
      .from(learningPathCompletions)
      .where(eq(learningPathCompletions.userId, userId))
      .orderBy(asc(learningPathCompletions.completedAt), asc(learningPathCompletions.id))
    return rows.map(convertCompletionRowToDomain)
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
}

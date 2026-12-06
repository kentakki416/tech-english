import {
  and,
  asc,
  count,
  DrizzleClient,
  eq,
  grammarActivities,
  grammarSectionProgress,
  isNull,
  max,
  users,
} from "@repo/db"
import type { GrammarActivityAnswerValue, GrammarAnswer } from "@repo/domain"

import { convertActivityToTestSubmission } from "../../lib/grammar-test"
import type {
  GrammarActivity,
  GrammarAnswerActivity,
  GrammarProgressReadOptions,
  GrammarProgressRepository,
  GrammarSectionProgress,
  GrammarTestSubmission,
  InsertGrammarActivityInput,
  MarkGrammarSectionCompletedInput,
  SaveGrammarTestProgressInput,
} from "../grammar-progress-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

type GrammarActivityRow = typeof grammarActivities.$inferSelect

type GrammarSectionProgressRow = typeof grammarSectionProgress.$inferSelect

/**
 * grammar_activities_shape_check で kind = 'answer' の行に必ずある列を、非 NULL の型にする
 */
const requireValue = <T>(value: T | null, column: string, activityId: number): T => {
  if (value === null) throw new Error(`grammar_activities.${column} is null for answer activity ${activityId}`)
  return value
}

/**
 * 答えの行の answer は 1 問の答え（items を持つのは章末テストの採点の行）
 */
const requireAnswerValue = (value: GrammarActivityAnswerValue | null, activityId: number): GrammarAnswer => {
  const answer = requireValue(value, "answer", activityId)
  if ("items" in answer) throw new Error(`grammar_activities.answer is a test answer for answer activity ${activityId}`)
  return answer
}

const convertActivityRowToDomain = (row: GrammarActivityRow): GrammarActivity => ({
  id: row.id,
  activeSeconds: row.activeSeconds,
  answer: row.answer,
  clientActivityId: row.clientActivityId,
  correctCount: row.correctCount,
  exerciseCount: row.exerciseCount,
  exerciseKey: row.exerciseKey,
  isCorrect: row.isCorrect,
  kind: row.kind,
  sectionKey: row.sectionKey,
  studyDate: row.studyDate,
  createdAt: row.createdAt,
})

const convertProgressRowToDomain = (row: GrammarSectionProgressRow): GrammarSectionProgress => ({
  completedActivityId: row.completedActivityId,
  completedAt: row.completedAt,
  completedStudyDate: row.completedStudyDate,
  correctCount: row.correctCount,
  exerciseCount: row.exerciseCount,
  sectionKey: row.sectionKey,
})

export class DrizzleGrammarProgressRepository implements GrammarProgressRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countTestSubmissions(
    userId: number,
    options?: GrammarProgressReadOptions,
  ): Promise<{ sectionKey: string; submissionCount: number }[]> {
    return this._resolveReader(options)
      .select({ sectionKey: grammarActivities.sectionKey, submissionCount: count() })
      .from(grammarActivities)
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.kind, "test")))
      .groupBy(grammarActivities.sectionKey)
      .orderBy(asc(grammarActivities.sectionKey))
  }

  public async findActivityByClientId(userId: number, clientActivityId: string, tx: TransactionContext): Promise<GrammarActivity | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select()
      .from(grammarActivities)
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.clientActivityId, clientActivityId)))
    return row ? convertActivityRowToDomain(row) : null
  }

  public async findLatestActivityCreatedAt(userId: number, tx: TransactionContext): Promise<Date | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ createdAt: max(grammarActivities.createdAt) })
      .from(grammarActivities)
      .where(eq(grammarActivities.userId, userId))
    return row?.createdAt ?? null
  }

  public async findProgress(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress | null> {
    const [row] = await this._resolveReader(options)
      .select()
      .from(grammarSectionProgress)
      .where(and(eq(grammarSectionProgress.userId, userId), eq(grammarSectionProgress.sectionKey, sectionKey)))
    return row ? convertProgressRowToDomain(row) : null
  }

  public async findProgressList(userId: number, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(grammarSectionProgress)
      .where(eq(grammarSectionProgress.userId, userId))
      .orderBy(asc(grammarSectionProgress.sectionKey))
    return rows.map(convertProgressRowToDomain)
  }

  public async findSectionAnswers(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarAnswerActivity[]> {
    const rows = await this._resolveReader(options)
      .select({
        id: grammarActivities.id,
        answer: grammarActivities.answer,
        exerciseKey: grammarActivities.exerciseKey,
        isCorrect: grammarActivities.isCorrect,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.sectionKey, sectionKey), eq(grammarActivities.kind, "answer")))
      .orderBy(asc(grammarActivities.id))
    return rows.map((row) => ({
      id: row.id,
      answer: requireAnswerValue(row.answer, row.id),
      exerciseKey: requireValue(row.exerciseKey, "exercise_key", row.id),
      isCorrect: requireValue(row.isCorrect, "is_correct", row.id),
      createdAt: row.createdAt,
    }))
  }

  public async findTestSubmissions(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarTestSubmission[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(grammarActivities)
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.sectionKey, sectionKey), eq(grammarActivities.kind, "test")))
      .orderBy(asc(grammarActivities.id))
    return rows.map((row) => convertActivityToTestSubmission(convertActivityRowToDomain(row)))
  }

  public async insertActivity(input: InsertGrammarActivityInput, tx: TransactionContext): Promise<GrammarActivity> {
    const [row] = await resolveDrizzleClient(this._db, tx).insert(grammarActivities).values(input).returning()
    return convertActivityRowToDomain(row)
  }

  public async insertProgressIfAbsent(
    input: { exerciseCount: number; sectionKey: string; userId: number },
    tx: TransactionContext,
  ): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values(input)
      .onConflictDoNothing({ target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey] })
  }

  /**
   * FOR NO KEY UPDATE にするのは、同じユーザーのほかのテーブルへの insert（外部キーの確認が取る FOR KEY SHARE）を待たせないため。
   * FOR NO KEY UPDATE 同士はぶつかるので、同じユーザーの文法の答え・完了と単語帳の答え（同じ行を同じロックで取る）が直列になる
   */
  public async lockUser(userId: number, tx: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("no key update")
    return rows.length > 0
  }

  public async markCompleted(input: MarkGrammarSectionCompletedInput, tx: TransactionContext): Promise<boolean> {
    const values = {
      completedActivityId: input.activityId,
      completedAt: input.completedAt,
      completedStudyDate: input.completedStudyDate,
      correctCount: input.correctCount,
      exerciseCount: input.exerciseCount,
    }
    const rows = await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values({ ...values, sectionKey: input.sectionKey, userId: input.userId })
      .onConflictDoUpdate({
        set: values,
        setWhere: isNull(grammarSectionProgress.completedAt),
        target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey],
      })
      .returning({ id: grammarSectionProgress.id })
    return rows.length > 0
  }

  public async saveTestProgress(input: SaveGrammarTestProgressInput, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values({
        completedActivityId: input.activityId,
        completedAt: input.completedAt,
        completedStudyDate: input.studyDate,
        correctCount: input.bestCorrectCount,
        exerciseCount: input.bestExerciseCount,
        sectionKey: input.sectionKey,
        userId: input.userId,
      })
      .onConflictDoUpdate({
        set: { correctCount: input.bestCorrectCount, exerciseCount: input.bestExerciseCount },
        target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey],
      })
  }

  private _resolveReader(options?: GrammarProgressReadOptions) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}

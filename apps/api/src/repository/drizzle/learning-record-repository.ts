import {
  and,
  asc,
  attemptAnswers,
  count,
  countDistinct,
  desc,
  DrizzleClient,
  eq,
  grammarActivities,
  grammarSectionProgress,
  gte,
  inArray,
  isNotNull,
  isNull,
  learningPathCompletions,
  lt,
  lte,
  notLike,
  passages,
  questions,
  readingAttempts,
  sourceDocuments,
  sourceTags,
  sql,
  tags,
  vocabularyReviews,
} from "@repo/db"
import {
  type AccuracyCount,
  countGrammarTestXpSources,
  type DailyXpActivityCounts,
  GRAMMAR_TEST_SECTION_NAME,
  type GrammarStudyRecord,
  type GrammarTestSubmissionRecord,
  type MissedQuestion,
  type PathCompletion,
  type ReadingSpeedAttempt,
  summarizeGrammarTestSubmissions,
  type TagAccuracyCount,
  type VocabularyStudyDay,
  type WeeklyMissionCounts,
} from "@repo/domain"

import type {
  DailyStudySummary,
  FindSubmittedAttemptsOptions,
  GrammarActivityFacts,
  GrammarTestSubmissionFacts,
  LearningRecordRepository,
  QuestionTypeAccuracyCount,
  ReadingDifficultySummary,
  ReadingSubmissionFacts,
  StudyTotals,
  SubmittedAttempt,
  VocabularyReviewFacts,
  XpActivityCounts,
} from "../learning-record-repository"
import type { ReadOptions, TransactionReadOptions } from "../read-options"
import type { TransactionContext } from "../transaction"

import { buildPublishedPassageCondition } from "./published-passage-condition"
import { resolveDrizzleClient, resolveDrizzleReader } from "./transaction-runner"
import { convertUtcTimestampTextToDate } from "./utc-timestamp"

/**
 * そのユーザーの提出した挑戦だけに絞る条件（(user_id, study_date) の index が効く）
 */
const buildSubmittedCondition = (userId: number) =>
  and(eq(readingAttempts.userId, userId), eq(readingAttempts.status, "submitted"))

/**
 * 単語帳の答えのうち、そのユーザーの行だけに絞る条件（(user_id, study_date) の index が効く）
 */
const buildReviewCondition = (userId: number) => eq(vocabularyReviews.userId, userId)

/**
 * 単語帳でカードを見ていた秒数の合計（行が無ければ 0）
 */
const sumReviewSeconds = sql<number>`coalesce(sum(${vocabularyReviews.activeSeconds}), 0)`.mapWith(Number)

/**
 * 文法の活動の時間の合計（行が無ければ 0）
 */
const sumGrammarSeconds = sql<number>`coalesce(sum(${grammarActivities.activeSeconds}), 0)`.mapWith(Number)

/**
 * 単語帳の答えのうち「覚えた」の数
 */
const countRememberedReviews = sql<number>`count(*) FILTER (WHERE ${vocabularyReviews.grade} = 'remembered')`.mapWith(Number)

/**
 * そのユーザーの、学習した日が range（from と to を含む）の単語帳の答えに絞る条件
 */
const buildReviewRangeCondition = (userId: number, range: { from: string; to: string }) =>
  and(buildReviewCondition(userId), gte(vocabularyReviews.studyDate, range.from), lte(vocabularyReviews.studyDate, range.to))

/**
 * そのユーザーの、学習した日が range（from と to を含む）の文法の活動に絞る条件
 */
const buildGrammarRangeCondition = (userId: number, range: { from: string; to: string }) =>
  and(eq(grammarActivities.userId, userId), gte(grammarActivities.studyDate, range.from), lte(grammarActivities.studyDate, range.to))

/**
 * 章末テストの行（{章のキー}.test）を外す条件。節の名前に test は使えない（教材の検査が止める）
 */
const buildNonTestSectionKeyCondition = (column: typeof grammarSectionProgress.sectionKey) => notLike(column, `%.${GRAMMAR_TEST_SECTION_NAME}`)

/**
 * 完了した節だけに絞る条件。range は完了した日（completed_study_date）の文字列で比べる（completed_at を SQL でタイムゾーンの日付にしない）
 */
const buildCompletedGrammarSectionCondition = (userId: number, range?: { from: string; to: string }) =>
  and(
    eq(grammarSectionProgress.userId, userId),
    isNotNull(grammarSectionProgress.completedAt),
    buildNonTestSectionKeyCondition(grammarSectionProgress.sectionKey),
    range ? gte(grammarSectionProgress.completedStudyDate, range.from) : undefined,
    range ? lte(grammarSectionProgress.completedStudyDate, range.to) : undefined,
  )

/**
 * 列の合計。pg の sum は bigint（文字列）で返り、行が無ければ NULL なので、0 に寄せて数値にする
 */
const sumColumn = (column: typeof readingAttempts.correctCount | typeof readingAttempts.elapsedSeconds | typeof readingAttempts.questionCount) =>
  sql<number>`coalesce(sum(${column}), 0)`.mapWith(Number)

/**
 * submitted の行は CHECK 制約（reading_attempts_submitted_columns_check）で採点結果と時間が必ずある。
 * 型の上では NULL になりうるので、ここで確かめてから非 NULL の型にする
 */
const requireSubmittedValue = <T>(value: T | null, column: string, attemptId: number): T => {
  if (value === null) throw new Error(`Submitted attempt has null ${column}: id=${attemptId}`)
  return value
}

/**
 * kind = 'test' の行は CHECK（grammar_activities_shape_check）で correct_count が必ずあるが、型の上では NULL になりうるので確かめる
 */
const requireTestCorrectCount = (value: number | null, activityId: number): number => {
  if (value === null) throw new Error(`Grammar test submission has null correct_count: id=${activityId}`)
  return value
}

/**
 * submission_rank が 1 の提出が、その問題の「初めて」の提出
 */
const buildRankedSubmissions = (reader: DrizzleClient["$primary"], userId: number) =>
  reader.$with("ranked_submissions").as(
    reader
      .select({
        id: readingAttempts.id,
        correctCount: readingAttempts.correctCount,
        elapsedSeconds: readingAttempts.elapsedSeconds,
        passageId: readingAttempts.passageId,
        studyDate: readingAttempts.studyDate,
        submissionRank: sql<number>`row_number() over (partition by ${readingAttempts.passageId} order by ${readingAttempts.submittedAt}, ${readingAttempts.id})`
          .mapWith(Number)
          .as("submission_rank"),
        submittedAt: readingAttempts.submittedAt,
      })
      .from(readingAttempts)
      .where(buildSubmittedCondition(userId)),
  )

/**
 * date の日の、XP の元になる活動が何も無い数を作る
 */
const createEmptyDailyXpActivityCounts = (date: string): DailyXpActivityCounts => ({
  date,
  grammarSections: { completedCount: 0, firstCorrectCount: 0 },
  grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
  readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
  readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
  vocabularyReviewCount: 0,
})

export class DrizzleLearningRecordRepository implements LearningRecordRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countXpActivities(
    userId: number,
    range?: { from: string; to: string },
    options?: ReadOptions,
  ): Promise<XpActivityCounts> {
    return this._countXpActivities(this._resolveReader(options), userId, { range })
  }

  public async countXpActivitiesUntil(userId: number, until: Date, options?: ReadOptions): Promise<XpActivityCounts> {
    return this._countXpActivities(this._resolveReader(options), userId, { until })
  }

  public async countWeeklyMissionActivities(
    userId: number,
    range: { from: string; to: string },
    options?: TransactionReadOptions,
  ): Promise<WeeklyMissionCounts> {
    const reader = resolveDrizzleReader(this._db, options)
    const [[submissions], [reviews], [grammarItems]] = await Promise.all([
      reader
        .select({ submissionCount: count() })
        .from(readingAttempts)
        .where(and(buildSubmittedCondition(userId), gte(readingAttempts.studyDate, range.from), lte(readingAttempts.studyDate, range.to))),
      reader
        .select({ reviewCount: count() })
        .from(vocabularyReviews)
        .where(buildReviewRangeCondition(userId, range)),
      reader
        .select({ completedCount: count() })
        .from(grammarSectionProgress)
        .where(
          and(
            eq(grammarSectionProgress.userId, userId),
            gte(grammarSectionProgress.completedStudyDate, range.from),
            lte(grammarSectionProgress.completedStudyDate, range.to),
          ),
        ),
    ])
    return { grammar: grammarItems.completedCount, reading: submissions.submissionCount, vocabulary: reviews.reviewCount }
  }

  public async countXpActivitiesByDate(userId: number, range: { from: string; to: string }): Promise<DailyXpActivityCounts[]> {
    const reader = this._resolveReader()
    const ranked = buildRankedSubmissions(reader, userId)
    const isFirst = sql`${ranked.submissionRank} = 1`
    const isRepeat = sql`${ranked.submissionRank} > 1`
    const [submissionRows, reviewRows, grammarSectionRows, grammarTestRecords] = await Promise.all([
      reader
        .with(ranked)
        .select({
          date: ranked.studyDate,
          firstCorrectCount: sql<number>`coalesce(sum(${ranked.correctCount}) FILTER (WHERE ${isFirst}), 0)`.mapWith(Number),
          firstSubmissionCount: sql<number>`count(*) FILTER (WHERE ${isFirst})`.mapWith(Number),
          repeatCorrectCount: sql<number>`coalesce(sum(${ranked.correctCount}) FILTER (WHERE ${isRepeat}), 0)`.mapWith(Number),
          repeatSubmissionCount: sql<number>`count(*) FILTER (WHERE ${isRepeat})`.mapWith(Number),
        })
        .from(ranked)
        .where(and(gte(ranked.studyDate, range.from), lte(ranked.studyDate, range.to)))
        .groupBy(ranked.studyDate),
      reader
        .select({ date: vocabularyReviews.studyDate, reviewCount: count() })
        .from(vocabularyReviews)
        .where(and(buildReviewCondition(userId), gte(vocabularyReviews.studyDate, range.from), lte(vocabularyReviews.studyDate, range.to)))
        .groupBy(vocabularyReviews.studyDate),
      reader
        .select({
          completedCount: count(),
          date: grammarSectionProgress.completedStudyDate,
          firstCorrectCount: sql<number>`coalesce(sum(${grammarSectionProgress.correctCount}), 0)`.mapWith(Number),
        })
        .from(grammarSectionProgress)
        .where(buildCompletedGrammarSectionCondition(userId, range))
        .groupBy(grammarSectionProgress.completedStudyDate),
      this._findGrammarTestRecords(reader, userId),
    ])

    const countsByDate = new Map<string, DailyXpActivityCounts>()
    /**
     * その日の数を countsByDate から返す。まだ無ければ、すべて 0 の数を作って countsByDate に入れてから返す
     */
    const findOrCreateDailyCounts = (date: string): DailyXpActivityCounts => {
      const existing = countsByDate.get(date)
      if (existing) return existing
      const created = createEmptyDailyXpActivityCounts(date)
      countsByDate.set(date, created)
      return created
    }
    for (const row of submissionRows) {
      if (row.date === null) continue
      const counts = findOrCreateDailyCounts(row.date)
      counts.readingFirstSubmissions = { correctCount: row.firstCorrectCount, submissionCount: row.firstSubmissionCount }
      counts.readingRepeatSubmissions = { correctCount: row.repeatCorrectCount, submissionCount: row.repeatSubmissionCount }
    }
    for (const row of reviewRows) {
      findOrCreateDailyCounts(row.date).vocabularyReviewCount = row.reviewCount
    }
    for (const row of grammarSectionRows) {
      if (row.date === null) continue
      findOrCreateDailyCounts(row.date).grammarSections = { completedCount: row.completedCount, firstCorrectCount: row.firstCorrectCount }
    }
    /**
     * 初めてか・最高点の伸びは全期間の採点で決めてから、日ごとに数える（countXpActivities と同じ）
     */
    const grammarTestSummaries = summarizeGrammarTestSubmissions(grammarTestRecords)
    const grammarTestDates = new Set(grammarTestSummaries.map((summary) => summary.studyDate).filter((date) => date >= range.from && date <= range.to))
    for (const date of grammarTestDates) {
      findOrCreateDailyCounts(date).grammarTests = countGrammarTestXpSources(grammarTestSummaries, { from: date, to: date })
    }
    return [...countsByDate.values()].sort((left, right) => left.date.localeCompare(right.date))
  }

  public async findFirstReadingSpeedAttempts(userId: number, range: { from: string; to: string }): Promise<ReadingSpeedAttempt[]> {
    const reader = this._resolveReader()
    const ranked = buildRankedSubmissions(reader, userId)
    const rows = await reader
      .with(ranked)
      .select({
        elapsedSeconds: ranked.elapsedSeconds,
        studyDate: ranked.studyDate,
        unansweredQuestionCount: count(attemptAnswers.id),
        wordCount: passages.wordCount,
      })
      .from(ranked)
      .innerJoin(passages, eq(passages.id, ranked.passageId))
      .leftJoin(attemptAnswers, and(eq(attemptAnswers.attemptId, ranked.id), isNull(attemptAnswers.selectedChoiceIndex)))
      .where(and(
        sql`${ranked.submissionRank} = 1`,
        gte(ranked.studyDate, range.from),
        lte(ranked.studyDate, range.to),
      ))
      .groupBy(ranked.id, ranked.elapsedSeconds, ranked.studyDate, passages.wordCount)
      .orderBy(asc(ranked.studyDate), asc(ranked.id))
    return rows.flatMap(({ elapsedSeconds, studyDate, ...counts }) =>
      (elapsedSeconds === null || studyDate === null ? [] : [{ ...counts, elapsedSeconds, studyDate }]))
  }

  public async findGrammarActivityFacts(
    userId: number,
    clientActivityId: string,
    options?: ReadOptions,
  ): Promise<GrammarActivityFacts | null> {
    const [row] = await this._resolveReader(options)
      .select({
        activityId: grammarActivities.id,
        completedCorrectCount: grammarSectionProgress.correctCount,
        kind: grammarActivities.kind,
        sectionKey: grammarActivities.sectionKey,
        studyDate: grammarActivities.studyDate,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      /**
       * 結ぶ条件に user_id と section_key を入れ、一意の索引（grammar_section_progress_user_id_section_key_key）で 1 行を引く
       * （completed_activity_id だけで結ぶと索引が無く全件を読む）。
       * 章末テストの行は外す（その correct_count は最高点で、節の 1 回目の正解の数と意味が違う）
       */
      .leftJoin(
        grammarSectionProgress,
        and(
          eq(grammarSectionProgress.userId, grammarActivities.userId),
          eq(grammarSectionProgress.sectionKey, grammarActivities.sectionKey),
          eq(grammarSectionProgress.completedActivityId, grammarActivities.id),
          buildNonTestSectionKeyCondition(grammarSectionProgress.sectionKey),
        ),
      )
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.clientActivityId, clientActivityId)))
    return row ?? null
  }

  public async findGrammarTestSubmissionFacts(
    userId: number,
    clientActivityId: string,
    options?: ReadOptions,
  ): Promise<GrammarTestSubmissionFacts | null> {
    const reader = this._resolveReader(options)
    const [target] = await reader
      .select({ id: grammarActivities.id, sectionKey: grammarActivities.sectionKey })
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.clientActivityId, clientActivityId),
          eq(grammarActivities.kind, "test"),
        ),
      )
    if (!target) return null
    const records = await this._findGrammarTestRecords(reader, userId, target.sectionKey)
    const summary = summarizeGrammarTestSubmissions(records).find((candidate) => candidate.id === target.id)
    const record = records.find((candidate) => candidate.id === target.id)
    if (!summary || !record) return null
    return {
      activityId: summary.id,
      correctCount: summary.correctCount,
      isFirstSubmission: summary.isFirstSubmission,
      previousBestCorrectCount: summary.previousBestCorrectCount,
      studyDate: summary.studyDate,
      createdAt: record.createdAt,
    }
  }

  public async findGrammarStudyRecords(userId: number, range: { from: string; to: string }): Promise<GrammarStudyRecord[]> {
    return this._db
      .select({
        id: grammarActivities.id,
        activeSeconds: grammarActivities.activeSeconds,
        correctCount: grammarActivities.correctCount,
        exerciseCount: grammarActivities.exerciseCount,
        isCorrect: grammarActivities.isCorrect,
        kind: grammarActivities.kind,
        sectionKey: grammarActivities.sectionKey,
        studyDate: grammarActivities.studyDate,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      .where(buildGrammarRangeCondition(userId, range))
      .orderBy(asc(grammarActivities.createdAt), asc(grammarActivities.id))
  }

  public async findMissedQuestions(userId: number, limit: number): Promise<{ items: MissedQuestion[]; totalCount: number }> {
    /**
     * answer_rank が 1 の回答が、その設問に最後に答えた回答
     */
    const rankedAnswers = this._db.$with("ranked_answers").as(
      this._db
        .select({
          answerRank: sql<number>`row_number() over (partition by ${attemptAnswers.questionId} order by ${readingAttempts.submittedAt} desc, ${readingAttempts.id} desc)`
            .mapWith(Number)
            .as("answer_rank"),
          attemptId: attemptAnswers.attemptId,
          isCorrect: attemptAnswers.isCorrect,
          passageId: readingAttempts.passageId,
          questionId: attemptAnswers.questionId,
          studyDate: readingAttempts.studyDate,
          submittedAt: readingAttempts.submittedAt,
        })
        .from(attemptAnswers)
        .innerJoin(readingAttempts, eq(readingAttempts.id, attemptAnswers.attemptId))
        .where(buildSubmittedCondition(userId)),
    )
    const rows = await this._db
      .with(rankedAnswers)
      .select({
        attemptId: rankedAnswers.attemptId,
        isPassagePublished: sql<boolean>`${buildPublishedPassageCondition()}`,
        passageId: rankedAnswers.passageId,
        passageTitle: passages.title,
        prompt: questions.prompt,
        questionId: rankedAnswers.questionId,
        questionType: questions.type,
        studyDate: rankedAnswers.studyDate,
        /**
         * LIMIT の前に数えるので、返さない行も含めた全部の数
         */
        totalCount: sql<number>`count(*) over ()`.mapWith(Number),
      })
      .from(rankedAnswers)
      .innerJoin(questions, eq(questions.id, rankedAnswers.questionId))
      .innerJoin(passages, eq(passages.id, rankedAnswers.passageId))
      .where(and(sql`${rankedAnswers.answerRank} = 1`, eq(rankedAnswers.isCorrect, false)))
      .orderBy(desc(rankedAnswers.submittedAt), desc(rankedAnswers.attemptId), asc(questions.orderIndex))
      .limit(limit)
    return {
      items: rows.map((row) => ({
        attempt: { id: row.attemptId, passageId: row.passageId, studyDate: requireSubmittedValue(row.studyDate, "study_date", row.attemptId) },
        isPassagePublished: row.isPassagePublished,
        passageTitle: row.passageTitle,
        question: { id: row.questionId, prompt: row.prompt, type: row.questionType },
      })),
      totalCount: rows[0]?.totalCount ?? 0,
    }
  }

  public async findPathCompletions(userId: number, options?: ReadOptions): Promise<PathCompletion[]> {
    return this._resolveReader(options)
      .select({ completedAt: learningPathCompletions.completedAt, tileKey: learningPathCompletions.tileKey })
      .from(learningPathCompletions)
      .where(eq(learningPathCompletions.userId, userId))
  }

  public async findReadingSubmissionFacts(
    userId: number,
    attemptId: number,
    options?: ReadOptions,
  ): Promise<ReadingSubmissionFacts | null> {
    const reader = this._resolveReader(options)
    const ranked = buildRankedSubmissions(reader, userId)
    const [attempt] = await reader.with(ranked).select().from(ranked).where(eq(ranked.id, attemptId))
    if (!attempt) return null
    return {
      correctCount: requireSubmittedValue(attempt.correctCount, "correct_count", attempt.id),
      isFirstSubmission: attempt.submissionRank === 1,
      studyDate: requireSubmittedValue(attempt.studyDate, "study_date", attempt.id),
      submittedAt: requireSubmittedValue(attempt.submittedAt, "submitted_at", attempt.id),
    }
  }

  /**
   * 挑戦・単語帳・文法の学習した日を別々に引き、和集合を日付の昇順にする
   */
  public async findStudyDates(userId: number, options?: TransactionReadOptions): Promise<string[]> {
    const reader = resolveDrizzleReader(this._db, options)
    const [attemptRows, reviewRows, grammarRows] = await Promise.all([
      reader
        .selectDistinct({ studyDate: readingAttempts.studyDate })
        .from(readingAttempts)
        .where(buildSubmittedCondition(userId)),
      reader
        .selectDistinct({ studyDate: vocabularyReviews.studyDate })
        .from(vocabularyReviews)
        .where(buildReviewCondition(userId)),
      reader
        .selectDistinct({ studyDate: grammarActivities.studyDate })
        .from(grammarActivities)
        .where(eq(grammarActivities.userId, userId)),
    ])
    const dates = new Set([
      ...attemptRows.flatMap((row) => (row.studyDate === null ? [] : [row.studyDate])),
      ...reviewRows.map((row) => row.studyDate),
      ...grammarRows.map((row) => row.studyDate),
    ])
    return [...dates].sort()
  }

  public async findSubmittedAttempts(userId: number, options: FindSubmittedAttemptsOptions): Promise<SubmittedAttempt[]> {
    const query = this._db
      .select({ attempt: readingAttempts, passageTitle: passages.title })
      .from(readingAttempts)
      .innerJoin(passages, eq(passages.id, readingAttempts.passageId))
      .where(
        and(
          buildSubmittedCondition(userId),
          options.date === undefined ? undefined : eq(readingAttempts.studyDate, options.date),
          options.range === undefined ? undefined : gte(readingAttempts.studyDate, options.range.from),
          options.range === undefined ? undefined : lte(readingAttempts.studyDate, options.range.to),
          /**
           * cursor は (submitted_at, id) の行の比較で続きを取る。cursor の挑戦をそのユーザーに限って引くので、
           * 他のユーザーの挑戦・存在しない id なら副問い合わせが NULL になり 0 件になる
           */
          options.cursor === undefined
            ? undefined
            : sql`(${readingAttempts.submittedAt}, ${readingAttempts.id}) < (SELECT cursor_attempt.submitted_at, cursor_attempt.id FROM reading_attempts AS cursor_attempt WHERE cursor_attempt.id = ${options.cursor} AND cursor_attempt.user_id = ${userId})`,
        ),
      )
      .orderBy(desc(readingAttempts.submittedAt), desc(readingAttempts.id))
      .$dynamic()
    const rows = await (options.limit === undefined ? query : query.limit(options.limit))
    return rows.map(({ attempt, passageTitle }) => ({
      id: attempt.id,
      correctCount: requireSubmittedValue(attempt.correctCount, "correct_count", attempt.id),
      elapsedSeconds: requireSubmittedValue(attempt.elapsedSeconds, "elapsed_seconds", attempt.id),
      isOvertime: requireSubmittedValue(attempt.isOvertime, "is_overtime", attempt.id),
      listenedBlockCount: attempt.listenedBlockCount,
      passageId: attempt.passageId,
      passageTitle,
      questionCount: requireSubmittedValue(attempt.questionCount, "question_count", attempt.id),
      studyDate: requireSubmittedValue(attempt.studyDate, "study_date", attempt.id),
      submittedAt: requireSubmittedValue(attempt.submittedAt, "submitted_at", attempt.id),
      translatedBlockCount: attempt.translatedBlockCount,
      translatedQuestionCount: attempt.translatedQuestionCount,
      wordLookupCount: attempt.wordLookupCount,
    }))
  }

  public async findVocabularyReviewFacts(
    userId: number,
    clientReviewId: string,
    options?: ReadOptions,
  ): Promise<VocabularyReviewFacts | null> {
    const [row] = await this._resolveReader(options)
      .select({
        studyDate: vocabularyReviews.studyDate,
        createdAt: vocabularyReviews.createdAt,
      })
      .from(vocabularyReviews)
      .where(and(buildReviewCondition(userId), eq(vocabularyReviews.clientReviewId, clientReviewId)))
    return row ?? null
  }

  public async hasActivityBefore(
    userId: number,
    at: { before: Date; studyDate: string },
    options?: ReadOptions,
  ): Promise<boolean> {
    const reader = this._resolveReader(options)
    const [attempts, reviews, grammarActivityRows] = await Promise.all([
      reader
        .select({ id: readingAttempts.id })
        .from(readingAttempts)
        .where(
          and(
            buildSubmittedCondition(userId),
            eq(readingAttempts.studyDate, at.studyDate),
            lt(readingAttempts.submittedAt, at.before),
          ),
        )
        .limit(1),
      reader
        .select({ id: vocabularyReviews.id })
        .from(vocabularyReviews)
        .where(
          and(
            buildReviewCondition(userId),
            eq(vocabularyReviews.studyDate, at.studyDate),
            lt(vocabularyReviews.createdAt, at.before),
          ),
        )
        .limit(1),
      /**
       * 文法の答えは比べない。答えの返事には報酬を出さないので、答えをその日の最初にすると、節の完了の画面で連続日数の知らせが出なくなる
       */
      reader
        .select({ id: grammarActivities.id })
        .from(grammarActivities)
        .where(
          and(
            eq(grammarActivities.userId, userId),
            eq(grammarActivities.studyDate, at.studyDate),
            inArray(grammarActivities.kind, ["complete", "test"]),
            lt(grammarActivities.createdAt, at.before),
          ),
        )
        .limit(1),
    ])
    return attempts.length > 0 || reviews.length > 0 || grammarActivityRows.length > 0
  }

  public async hasMultipleActivitiesOn(userId: number, studyDate: string, tx: TransactionContext): Promise<boolean> {
    const client = resolveDrizzleClient(this._db, tx)
    const [attempts, reviews, grammarActivityRows] = await Promise.all([
      client
        .select({ id: readingAttempts.id })
        .from(readingAttempts)
        .where(and(buildSubmittedCondition(userId), eq(readingAttempts.studyDate, studyDate)))
        .limit(2),
      client
        .select({ id: vocabularyReviews.id })
        .from(vocabularyReviews)
        .where(and(buildReviewCondition(userId), eq(vocabularyReviews.studyDate, studyDate)))
        .limit(2),
      client
        .select({ id: grammarActivities.id })
        .from(grammarActivities)
        .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.studyDate, studyDate)))
        .limit(2),
    ])
    return attempts.length + reviews.length + grammarActivityRows.length >= 2
  }
  public async summarizeAccuracyByQuestionType(userId: number): Promise<QuestionTypeAccuracyCount[]> {
    return this._db
      .select({
        correctCount: sql<number>`count(*) FILTER (WHERE ${attemptAnswers.isCorrect})`.mapWith(Number),
        questionCount: count(),
        type: questions.type,
      })
      .from(attemptAnswers)
      .innerJoin(readingAttempts, eq(readingAttempts.id, attemptAnswers.attemptId))
      .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
      .where(buildSubmittedCondition(userId))
      .groupBy(questions.type)
      .orderBy(asc(questions.type))
  }

  public async summarizeAccuracyByTag(userId: number): Promise<TagAccuracyCount[]> {
    const rows = await this._db
      .select({
        correctCount: sql<number>`count(*) FILTER (WHERE ${attemptAnswers.isCorrect})`.mapWith(Number),
        questionCount: count(),
        tagId: tags.id,
        tagName: tags.name,
      })
      .from(attemptAnswers)
      .innerJoin(readingAttempts, eq(readingAttempts.id, attemptAnswers.attemptId))
      .innerJoin(passages, eq(passages.id, readingAttempts.passageId))
      .innerJoin(sourceDocuments, eq(sourceDocuments.id, passages.sourceDocumentId))
      .innerJoin(sourceTags, eq(sourceTags.sourceId, sourceDocuments.sourceId))
      .innerJoin(tags, eq(tags.id, sourceTags.tagId))
      .where(buildSubmittedCondition(userId))
      .groupBy(tags.id, tags.name)
    return rows.map(({ correctCount, questionCount, tagId, tagName }) => ({ correctCount, questionCount, tag: { id: tagId, name: tagName } }))
  }

  public async summarizeByDate(userId: number, range: { from: string; to: string }): Promise<DailyStudySummary[]> {
    /**
     * 挑戦・単語帳・文法を別々に日ごとに集計し、日付で合わせる（1 本の UNION ALL にすると、全部の列を NULL で埋め合わせる形になり読みにくいため）
     */
    const [attemptRows, reviewRows, grammarRows] = await Promise.all([
      this._db
        .select({
          attemptCount: count(),
          correctCount: sumColumn(readingAttempts.correctCount),
          date: readingAttempts.studyDate,
          questionCount: sumColumn(readingAttempts.questionCount),
          studySeconds: sumColumn(readingAttempts.elapsedSeconds),
        })
        .from(readingAttempts)
        .where(
          and(
            buildSubmittedCondition(userId),
            gte(readingAttempts.studyDate, range.from),
            lte(readingAttempts.studyDate, range.to),
          ),
        )
        .groupBy(readingAttempts.studyDate),
      this.summarizeVocabularyByDate(userId, range),
      this._db
        .select({
          date: grammarActivities.studyDate,
          sectionCount: sql<number>`count(DISTINCT ${grammarActivities.sectionKey}) FILTER (WHERE ${grammarActivities.kind} <> 'test')`.mapWith(Number),
          studySeconds: sumGrammarSeconds,
          testCount: sql<number>`count(*) FILTER (WHERE ${grammarActivities.kind} = 'test')`.mapWith(Number),
        })
        .from(grammarActivities)
        .where(buildGrammarRangeCondition(userId, range))
        .groupBy(grammarActivities.studyDate),
    ])

    const dailySummaryByDate = new Map<string, DailyStudySummary>()
    /**
     * その日の集計を dailySummaryByDate から返す。まだ無ければ、すべて 0 の集計を作って dailySummaryByDate に入れてから返す
     */
    const findOrCreateDailySummary = (date: string): DailyStudySummary => {
      const existing = dailySummaryByDate.get(date)
      if (existing) return existing
      const created = {
        attemptCount: 0,
        cardCount: 0,
        correctCount: 0,
        date,
        grammarSectionCount: 0,
        grammarTestCount: 0,
        questionCount: 0,
        rememberedCount: 0,
        studySeconds: 0,
      }
      dailySummaryByDate.set(date, created)
      return created
    }
    for (const { date, ...summary } of attemptRows) {
      if (date === null) continue
      Object.assign(findOrCreateDailySummary(date), summary)
    }
    /**
     * 挑戦の側を先に入れてから足す（挑戦の Object.assign が studySeconds を上書きするため、順番を変えない）
     */
    for (const row of reviewRows) {
      const day = findOrCreateDailySummary(row.studyDate)
      day.cardCount = row.cardCount
      day.rememberedCount = row.rememberedCount
      day.studySeconds += row.studySeconds
    }
    for (const row of grammarRows) {
      const day = findOrCreateDailySummary(row.date)
      day.grammarSectionCount = row.sectionCount
      day.grammarTestCount = row.testCount
      day.studySeconds += row.studySeconds
    }
    return [...dailySummaryByDate.values()].sort((left, right) => left.date.localeCompare(right.date))
  }

  public async summarizeNoAssistAccuracy(userId: number): Promise<AccuracyCount> {
    const [row] = await this._db
      .select({
        correctCount: sumColumn(readingAttempts.correctCount),
        questionCount: sumColumn(readingAttempts.questionCount),
      })
      .from(readingAttempts)
      .where(
        and(
          buildSubmittedCondition(userId),
          eq(readingAttempts.listenedBlockCount, 0),
          eq(readingAttempts.translatedBlockCount, 0),
          eq(readingAttempts.translatedQuestionCount, 0),
          eq(readingAttempts.wordLookupCount, 0),
        ),
      )
    return row
  }

  public async summarizeReadingByDifficulty(userId: number): Promise<ReadingDifficultySummary[]> {
    return this._db
      .select({
        correctCount: sumColumn(readingAttempts.correctCount),
        difficulty: passages.difficulty,
        passageCount: countDistinct(readingAttempts.passageId),
        questionCount: sumColumn(readingAttempts.questionCount),
      })
      .from(readingAttempts)
      .innerJoin(passages, eq(passages.id, readingAttempts.passageId))
      .where(buildSubmittedCondition(userId))
      .groupBy(passages.difficulty)
      .orderBy(sql`${passages.difficulty} asc nulls last`)
  }

  public async summarizeTotals(userId: number): Promise<StudyTotals> {
    const [[row], [review], [grammar]] = await Promise.all([
      this._db
        .select({
          attemptCount: count(),
          correctCount: sumColumn(readingAttempts.correctCount),
          passageCount: countDistinct(readingAttempts.passageId),
          questionCount: sumColumn(readingAttempts.questionCount),
          studySeconds: sumColumn(readingAttempts.elapsedSeconds),
        })
        .from(readingAttempts)
        .where(buildSubmittedCondition(userId)),
      this._db.select({ studySeconds: sumReviewSeconds }).from(vocabularyReviews).where(buildReviewCondition(userId)),
      this._db.select({ studySeconds: sumGrammarSeconds }).from(grammarActivities).where(eq(grammarActivities.userId, userId)),
    ])
    return { ...row, studySeconds: row.studySeconds + review.studySeconds + grammar.studySeconds }
  }

  public async summarizeVocabularyByDate(userId: number, range: { from: string; to: string }): Promise<VocabularyStudyDay[]> {
    const rows = await this._db
      .select({
        cardCount: count(),
        /**
         * 集計の結果は列の型で変換されないので、文字列で読んで Date にする
         */
        lastReviewedAt: sql<string>`max(${vocabularyReviews.createdAt})::text`,
        rememberedCount: countRememberedReviews,
        studyDate: vocabularyReviews.studyDate,
        studySeconds: sumReviewSeconds,
      })
      .from(vocabularyReviews)
      .where(buildReviewRangeCondition(userId, range))
      .groupBy(vocabularyReviews.studyDate)
      .orderBy(asc(vocabularyReviews.studyDate))
    return rows.map((row) => ({ ...row, lastReviewedAt: convertUtcTimestampTextToDate(row.lastReviewedAt) }))
  }

  /**
   * XP の元になる活動を数える。range は study_date（文法の節は完了した日）で、until は活動の時刻で絞る
   */
  private async _countXpActivities(
    reader: DrizzleClient["$primary"],
    userId: number,
    filter: { range?: { from: string; to: string }; until?: Date },
  ): Promise<XpActivityCounts> {
    const { range, until } = filter
    const ranked = buildRankedSubmissions(reader, userId)
    const isFirst = sql`${ranked.submissionRank} = 1`
    const isRepeat = sql`${ranked.submissionRank} > 1`
    const [[submissions], [reviews], [grammarSections], grammarTestRecords] = await Promise.all([
      reader
        .with(ranked)
        .select({
          firstCorrectCount: sql<number>`coalesce(sum(${ranked.correctCount}) FILTER (WHERE ${isFirst}), 0)`.mapWith(Number),
          firstSubmissionCount: sql<number>`count(*) FILTER (WHERE ${isFirst})`.mapWith(Number),
          repeatCorrectCount: sql<number>`coalesce(sum(${ranked.correctCount}) FILTER (WHERE ${isRepeat}), 0)`.mapWith(Number),
          repeatSubmissionCount: sql<number>`count(*) FILTER (WHERE ${isRepeat})`.mapWith(Number),
        })
        .from(ranked)
        .where(
          and(
            range ? gte(ranked.studyDate, range.from) : undefined,
            range ? lte(ranked.studyDate, range.to) : undefined,
            until ? lte(ranked.submittedAt, until) : undefined,
          ),
        ),
      reader
        .select({ reviewCount: count() })
        .from(vocabularyReviews)
        .where(
          and(
            buildReviewCondition(userId),
            range ? gte(vocabularyReviews.studyDate, range.from) : undefined,
            range ? lte(vocabularyReviews.studyDate, range.to) : undefined,
            until ? lte(vocabularyReviews.createdAt, until) : undefined,
          ),
        ),
      reader
        .select({
          completedCount: count(),
          firstCorrectCount: sql<number>`coalesce(sum(${grammarSectionProgress.correctCount}), 0)`.mapWith(Number),
        })
        .from(grammarSectionProgress)
        .where(
          and(
            buildCompletedGrammarSectionCondition(userId, range),
            until ? lte(grammarSectionProgress.completedAt, until) : undefined,
          ),
        ),
      this._findGrammarTestRecords(reader, userId),
    ])
    const grammarTestRecordsUntil = until === undefined ? grammarTestRecords : grammarTestRecords.filter((record) => record.createdAt <= until)
    return {
      grammarSections: { completedCount: grammarSections.completedCount, firstCorrectCount: grammarSections.firstCorrectCount },
      grammarTests: countGrammarTestXpSources(summarizeGrammarTestSubmissions(grammarTestRecordsUntil), range),
      readingFirstSubmissions: { correctCount: submissions.firstCorrectCount, submissionCount: submissions.firstSubmissionCount },
      readingRepeatSubmissions: { correctCount: submissions.repeatCorrectCount, submissionCount: submissions.repeatSubmissionCount },
      vocabularyReviewCount: reviews.reviewCount,
    }
  }

  /**
   * ユーザーの章末テストの採点（kind = 'test' の行）を id の順に返す。sectionKey を渡すとその章だけ。correct_count が NULL の行があれば throw する
   */
  private async _findGrammarTestRecords(
    reader: DrizzleClient["$primary"],
    userId: number,
    sectionKey?: string,
  ): Promise<GrammarTestSubmissionRecord[]> {
    /**
     * 1 ユーザーの採点は章 × 数回で数十行なので、最高点の伸びは SQL の窓関数で書かずに、ここで返した行を domain で数える
     */
    const rows = await reader
      .select({
        id: grammarActivities.id,
        correctCount: grammarActivities.correctCount,
        sectionKey: grammarActivities.sectionKey,
        studyDate: grammarActivities.studyDate,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.kind, "test"),
          sectionKey === undefined ? undefined : eq(grammarActivities.sectionKey, sectionKey),
        ),
      )
      .orderBy(asc(grammarActivities.id))
    return rows.map((row) => ({ ...row, correctCount: requireTestCorrectCount(row.correctCount, row.id) }))
  }

  /**
   * options.fromPrimary なら primary の client を、そうでなければ read replica に流す client を返す
   */
  private _resolveReader(options?: ReadOptions): DrizzleClient["$primary"] {
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}

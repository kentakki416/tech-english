import type { User, UserGoal } from "@repo/domain"

import type { LearningRecordRepository, SubmittedAttempt, UserGoalRepository, UserRepository } from "../../../src/repository"

/**
 * Asia/Tokyo では 2026-10-11（日曜）の 00:30
 */
export const FIXED_NOW = new Date("2026-10-10T15:30:00.000Z")

export const USER: User = {
  id: 7,
  avatarUrl: null,
  email: "learner@example.com",
  name: "Learner",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  updatedAt: new Date("2026-09-01T00:00:00.000Z"),
}

/**
 * UserRepository の mock を作る。lockUser はロックを取れた（true）を返す
 */
export const createMockUserRepository = () => ({
  create: vi.fn<UserRepository["create"]>(),
  deleteById: vi.fn<UserRepository["deleteById"]>(),
  findByEmail: vi.fn<UserRepository["findByEmail"]>(),
  findById: vi.fn<UserRepository["findById"]>(),
  findForAdmin: vi.fn<UserRepository["findForAdmin"]>(),
  lockUser: vi.fn<UserRepository["lockUser"]>().mockResolvedValue(true),
  updateProfile: vi.fn<UserRepository["updateProfile"]>(),
  updateTimezone: vi.fn<UserRepository["updateTimezone"]>(),
})

/**
 * LearningRecordRepository の mock を作る。既定は挑戦が 0 件のときの値を返す
 */
export const createMockLearningRecordRepository = () => ({
  countXpActivities: vi.fn<LearningRecordRepository["countXpActivities"]>().mockResolvedValue({
    grammarSections: { completedCount: 0, firstCorrectCount: 0 },
    grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
    readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
    readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
    vocabularyReviewCount: 0,
  }),
  countWeeklyMissionActivities: vi.fn<LearningRecordRepository["countWeeklyMissionActivities"]>().mockResolvedValue({ grammar: 0, reading: 0, vocabulary: 0 }),
  countXpActivitiesByDate: vi.fn<LearningRecordRepository["countXpActivitiesByDate"]>().mockResolvedValue([]),
  countXpActivitiesUntil: vi.fn<LearningRecordRepository["countXpActivitiesUntil"]>().mockResolvedValue({
    grammarSections: { completedCount: 0, firstCorrectCount: 0 },
    grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
    readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
    readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
    vocabularyReviewCount: 0,
  }),
  findFirstReadingSpeedAttempts: vi.fn<LearningRecordRepository["findFirstReadingSpeedAttempts"]>().mockResolvedValue([]),
  findGrammarActivityFacts: vi.fn<LearningRecordRepository["findGrammarActivityFacts"]>().mockResolvedValue(null),
  findGrammarStudyRecords: vi.fn<LearningRecordRepository["findGrammarStudyRecords"]>().mockResolvedValue([]),
  findGrammarTestSubmissionFacts: vi.fn<LearningRecordRepository["findGrammarTestSubmissionFacts"]>().mockResolvedValue(null),
  findMissedQuestions: vi.fn<LearningRecordRepository["findMissedQuestions"]>().mockResolvedValue({ items: [], totalCount: 0 }),
  findPathCompletions: vi.fn<LearningRecordRepository["findPathCompletions"]>().mockResolvedValue([]),
  findReadingSubmissionFacts: vi.fn<LearningRecordRepository["findReadingSubmissionFacts"]>().mockResolvedValue(null),
  findStudyDates: vi.fn<LearningRecordRepository["findStudyDates"]>().mockResolvedValue([]),
  findSubmittedAttempts: vi.fn<LearningRecordRepository["findSubmittedAttempts"]>().mockResolvedValue([]),
  findVocabularyReviewFacts: vi.fn<LearningRecordRepository["findVocabularyReviewFacts"]>().mockResolvedValue(null),
  hasActivityBefore: vi.fn<LearningRecordRepository["hasActivityBefore"]>().mockResolvedValue(false),
  hasMultipleActivitiesOn: vi.fn<LearningRecordRepository["hasMultipleActivitiesOn"]>().mockResolvedValue(false),
  summarizeAccuracyByQuestionType: vi.fn<LearningRecordRepository["summarizeAccuracyByQuestionType"]>().mockResolvedValue([]),
  summarizeAccuracyByTag: vi.fn<LearningRecordRepository["summarizeAccuracyByTag"]>().mockResolvedValue([]),
  summarizeByDate: vi.fn<LearningRecordRepository["summarizeByDate"]>().mockResolvedValue([]),
  summarizeNoAssistAccuracy: vi
    .fn<LearningRecordRepository["summarizeNoAssistAccuracy"]>()
    .mockResolvedValue({ correctCount: 0, questionCount: 0 }),
  summarizeReadingByDifficulty: vi.fn<LearningRecordRepository["summarizeReadingByDifficulty"]>().mockResolvedValue([]),
  summarizeTotals: vi.fn<LearningRecordRepository["summarizeTotals"]>().mockResolvedValue({
    attemptCount: 0,
    correctCount: 0,
    passageCount: 0,
    questionCount: 0,
    studySeconds: 0,
  }),
  summarizeVocabularyByDate: vi.fn<LearningRecordRepository["summarizeVocabularyByDate"]>().mockResolvedValue([]),
})

/**
 * UserGoalRepository の mock を作る。既定は目標が未設定
 */
export const createMockUserGoalRepository = () => ({
  findByUserId: vi.fn<UserGoalRepository["findByUserId"]>().mockResolvedValue(null),
  upsertByUserId: vi.fn<UserGoalRepository["upsertByUserId"]>(),
})

/**
 * 提出した挑戦の一覧の 1 件（ID 301・4 問中 3 問正解・補助なし）を作る
 */
export const buildSubmittedAttempt = (overrides: Partial<SubmittedAttempt> = {}): SubmittedAttempt => ({
  id: 301,
  correctCount: 3,
  elapsedSeconds: 312,
  isOvertime: false,
  listenedBlockCount: 0,
  passageId: 11,
  passageTitle: "Synchronizing with Effects",
  questionCount: 4,
  studyDate: "2026-10-10",
  submittedAt: new Date("2026-10-09T23:14:00.000Z"),
  translatedBlockCount: 0,
  translatedQuestionCount: 0,
  wordLookupCount: 0,
  ...overrides,
})

/**
 * テストのユーザーの目標（月・水・金に 30 分ずつ学ぶ予定。週の目標は 90 分）を作る
 */
export const buildUserGoal = (overrides: Partial<UserGoal> = {}): UserGoal => ({
  id: 1,
  goalText: "英語の公式ドキュメントを辞書なしで読めるようになる",
  studySchedule: { dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] },
  studyScheduleUpdatedAt: new Date("2026-10-01T00:00:00.000Z"),
  targetDate: "2027-03-31",
  userId: USER.id,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
  ...overrides,
})

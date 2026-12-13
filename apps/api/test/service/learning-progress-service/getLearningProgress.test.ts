import { type DailyXpActivityCounts, filterVisibleGrammarCatalog } from "@repo/domain"

import { getLearningProgress } from "../../../src/service/learning-progress-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildProgress, createMockGrammarProgressRepository } from "../grammar-progress-service/fixtures"
import {
  buildUserGoal,
  createMockLearningRecordRepository,
  createMockUserGoalRepository,
  createMockUserRepository,
  FIXED_NOW,
  USER,
} from "../learning-record-service/fixtures"
import { createMockUserSubscriptionRepository } from "../plan-service/fixtures"
import { createMockVocabularyRepository } from "../vocabulary-service/fixtures"

/**
 * FIXED_NOW は Asia/Tokyo で 2026-10-11（日曜）。今週は 10-05〜10-11
 */
const DEPS = { now: FIXED_NOW, promoProUntil: null }

/**
 * 下書きの章も見える目次（alpha〈Free・節 3 分と 5 分・章末テスト 10 分〉、beta〈Free・節 9 分・章末テスト 10 分〉、gamma〈Pro〉）
 */
const CATALOG_WITH_DRAFTS = filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: true })

/**
 * Asia/Tokyo で 2026-10-05（月曜）の 00:30
 */
const THIS_MONDAY = new Date("2026-10-04T15:30:00.000Z")

const ALPHA_COMPLETIONS = ["alpha.one", "alpha.two", "alpha.test"].map((tileKey) => ({ completedAt: THIS_MONDAY, tileKey }))

/**
 * date の日の、何もしていない XP の元の数を作る。overrides で数を変える
 */
const buildDailyCounts = (date: string, overrides: Partial<Omit<DailyXpActivityCounts, "date">> = {}): DailyXpActivityCounts => ({
  date,
  grammarSections: { completedCount: 0, firstCorrectCount: 0 },
  grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
  readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
  readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
  vocabularyReviewCount: 0,
  ...overrides,
})

/**
 * 全部の repository の mock を持つ repo を作る。ユーザーは USER（Asia/Tokyo）、契約は無い（Free）
 */
const setup = () => {
  const repo = {
    grammarContentRepository: createMockGrammarContentRepository(),
    grammarProgressRepository: createMockGrammarProgressRepository(),
    learningRecordRepository: createMockLearningRecordRepository(),
    userGoalRepository: createMockUserGoalRepository(),
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
    vocabularyRepository: createMockVocabularyRepository(),
  }
  repo.userRepository.findById.mockResolvedValue(USER)
  return repo
}

describe("getLearningProgress", () => {
  describe("正常系", () => {
    it("直近 12 週の XP・4 機能の到達度・予定から求めた見通しを返し、依存を正しい引数で呼ぶ", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(CATALOG_WITH_DRAFTS)
      repo.learningRecordRepository.countXpActivitiesByDate.mockResolvedValue([
        buildDailyCounts("2026-09-28", { vocabularyReviewCount: 3 }),
        buildDailyCounts("2026-10-05", { readingFirstSubmissions: { correctCount: 2, submissionCount: 1 } }),
      ])
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue(ALPHA_COMPLETIONS)
      repo.learningRecordRepository.summarizeReadingByDifficulty.mockResolvedValue([
        { correctCount: 5, difficulty: 1, passageCount: 1, questionCount: 6 },
        { correctCount: 1, difficulty: 3, passageCount: 2, questionCount: 3 },
        { correctCount: 2, difficulty: null, passageCount: 1, questionCount: 3 },
      ])
      repo.vocabularyRepository.summarize.mockResolvedValue({ dueCount: 0, learningCount: 4, masteredCount: 12, newCount: 0, newStartedTodayCount: 0, nextDueDate: null })
      repo.grammarProgressRepository.findProgressList.mockResolvedValue(
        ["alpha.one", "alpha.two", "alpha.test"].map((sectionKey) => buildProgress({ completedAt: THIS_MONDAY, sectionKey })),
      )
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({
        studySchedule: { dailyMinutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] },
        targetDate: "2026-10-13",
      }))

      const result = await getLearningProgress(USER.id, repo, DEPS)

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual({
        /**
         * beta の残り 19 分を毎日 10 分で、明日（10-12）から 2 日。gamma は Free では鍵なので飛ばす
         */
        forecast: {
          dailyMinutes: 10,
          lockedUnitCount: 1,
          targetDate: "2026-10-13",
          targetUnitNumber: 2,
          units: [{ completionDate: "2026-10-13", title: expect.any(String), unitNumber: 2 }],
        },
        mastery: {
          grammar: { chapterCount: 3, completedChapterCount: 1 },
          path: { completedUnitCount: 1, currentUnitNumber: 2, hasStarted: true, unitStates: ["completed", "current", "locked"] },
          reading: {
            accuracyPercent: 67,
            byDifficulty: [
              { accuracyPercent: 83, correctCount: 5, difficulty: 1, passageCount: 1, questionCount: 6 },
              { accuracyPercent: null, correctCount: 0, difficulty: 2, passageCount: 0, questionCount: 0 },
              { accuracyPercent: 33, correctCount: 1, difficulty: 3, passageCount: 2, questionCount: 3 },
            ],
            correctCount: 8,
            passageCount: 4,
            questionCount: 12,
          },
          vocabulary: { masteredCount: 12 },
        },
        today: "2026-10-11",
        xpWeeks: expect.any(Array),
      })
      expect(result.value.xpWeeks).toHaveLength(12)
      expect(result.value.xpWeeks[0]).toEqual({ end: "2026-07-26", start: "2026-07-20", xp: 0 })
      /**
       * 今週は読解の初めての提出（10 + 5 × 2）と、月曜に終えた alpha のユニット（20）
       */
      expect(result.value.xpWeeks.slice(-2)).toEqual([
        { end: "2026-10-04", start: "2026-09-28", xp: 3 },
        { end: "2026-10-11", start: "2026-10-05", xp: 10 + 10 + 20 },
      ])
      expect(repo.learningRecordRepository.countXpActivitiesByDate).toHaveBeenCalledWith(USER.id, { from: "2026-07-20", to: "2026-10-11" })
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, "2026-10-11")
      expect(repo.grammarProgressRepository.findProgressList).toHaveBeenCalledWith(USER.id)
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("Pro（全員 Pro の期間の中）なら鍵のユニットが無く、最後のユニットまで見通す", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(CATALOG_WITH_DRAFTS)
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue(ALPHA_COMPLETIONS)
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({
        studySchedule: { dailyMinutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] },
        targetDate: null,
      }))

      const result = await getLearningProgress(USER.id, repo, { now: FIXED_NOW, promoProUntil: new Date("2026-12-31T00:00:00.000Z") })

      expect(result.ok && result.value.forecast).toEqual({
        dailyMinutes: 10,
        lockedUnitCount: 0,
        targetDate: null,
        targetUnitNumber: null,
        units: [
          { completionDate: "2026-10-13", title: expect.any(String), unitNumber: 2 },
          { completionDate: "2026-10-15", title: expect.any(String), unitNumber: 3 },
        ],
      })
      expect(result.ok && result.value.mastery.path.unitStates).toEqual(["completed", "current", "upcoming"])
    })

    it("学習の記録が無ければ、XP は 12 週とも 0・到達度は 0（正答率は null）・現在地は第 1 ユニットで、予定が無ければ見通しは null", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal({ studySchedule: null }))

      const result = await getLearningProgress(USER.id, repo, DEPS)

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.forecast).toBeNull()
      expect(result.value.xpWeeks.map((week) => week.xp)).toEqual(Array.from({ length: 12 }, () => 0))
      expect(result.value.mastery).toEqual({
        grammar: { chapterCount: 1, completedChapterCount: 0 },
        path: { completedUnitCount: 0, currentUnitNumber: 1, hasStarted: false, unitStates: ["current"] },
        reading: {
          accuracyPercent: null,
          byDifficulty: [1, 2, 3].map((difficulty) => ({ accuracyPercent: null, correctCount: 0, difficulty, passageCount: 0, questionCount: 0 })),
          correctCount: 0,
          passageCount: 0,
          questionCount: 0,
        },
        vocabulary: { masteredCount: 0 },
      })
    })

    it("目標が無ければ見通しは null", async () => {
      const repo = setup()

      const result = await getLearningProgress(USER.id, repo, DEPS)

      expect(result.ok && result.value.forecast).toBeNull()
    })
  })

  describe("異常系", () => {
    it("ユーザーが存在しなければ 401 を返し、学習の記録を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getLearningProgress(USER.id, repo, DEPS)

      expect(result.ok).toBe(false)
      if (result.ok) return
      expect(result.error.statusCode).toBe(401)
      expect(repo.learningRecordRepository.countXpActivitiesByDate).not.toHaveBeenCalled()
    })

    it("repository の想定外のエラーはそのまま伝わる", async () => {
      const repo = setup()
      repo.learningRecordRepository.summarizeReadingByDifficulty.mockRejectedValue(new Error("db down"))

      await expect(getLearningProgress(USER.id, repo, DEPS)).rejects.toThrow("db down")
    })
  })
})

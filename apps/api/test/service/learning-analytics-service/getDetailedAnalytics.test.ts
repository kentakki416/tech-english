import { buildDetailedAnalyticsSample, listRecentWeeks, type MissedQuestion } from "@repo/domain"

import { getDetailedAnalytics } from "../../../src/service/learning-analytics-service"
import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, USER } from "../learning-record-service/fixtures"
import { buildUserSubscription, createMockUserSubscriptionRepository } from "../plan-service/fixtures"

/**
 * FIXED_NOW は Asia/Tokyo で 2026-10-11（日曜）。直近 12 週は 2026-07-20〜2026-10-11
 */
const TODAY = "2026-10-11"

const WEEKS = listRecentWeeks(TODAY, 12)

const MISSED_QUESTION: MissedQuestion = {
  attempt: { id: 31, passageId: 4, studyDate: "2026-10-09" },
  isPassagePublished: true,
  passageTitle: "Synchronizing with Effects",
  question: { id: 12, prompt: "What is the main purpose of this passage?", type: "main_idea" },
}

/**
 * ユーザーは USER（Asia/Tokyo）。plan が pro なら期限なしの Pro の契約、free なら契約なし
 */
const setup = (plan: "free" | "pro") => {
  const repo = {
    learningRecordRepository: createMockLearningRecordRepository(),
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
  }
  repo.userRepository.findById.mockResolvedValue(USER)
  if (plan === "pro") repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))
  return repo
}

describe("getDetailedAnalytics", () => {
  describe("正常系", () => {
    it("Pro なら、設問の多い順の先頭 8 個のタグの正答率・直近 12 週の読む速さ・間違えたままの設問を返し、依存を正しい引数で呼ぶ", async () => {
      const repo = setup("pro")
      /**
       * 設問の数が 9〜1 の 9 個のタグ。一番設問の少ない tag-9（正答 0）は 8 個に入らず、tag-8（2 問・正答 0）は設問が少なくて比べないので、一番低いのは tag-3
       */
      repo.learningRecordRepository.summarizeAccuracyByTag.mockResolvedValue(
        Array.from({ length: 9 }, (_, index) => ({
          correctCount: index >= 7 ? 0 : index === 2 ? 1 : 9 - index - 1,
          questionCount: 9 - index,
          tag: { id: index + 1, name: `tag-${index + 1}` },
        })),
      )
      /**
       * 2 件目は設問に答えずに 5 秒で提出した挑戦（3120 WPM）で、週の速さに入らない
       */
      repo.learningRecordRepository.findFirstReadingSpeedAttempts.mockResolvedValue([
        { elapsedSeconds: 180, studyDate: "2026-10-06", unansweredQuestionCount: 0, wordCount: 300 },
        { elapsedSeconds: 5, studyDate: "2026-10-07", unansweredQuestionCount: 3, wordCount: 260 },
      ])
      repo.learningRecordRepository.findMissedQuestions.mockResolvedValue({ items: [MISSED_QUESTION], totalCount: 4 })

      const result = await getDetailedAnalytics(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual({
        canSeeDetailedAnalytics: true,
        missedQuestionCount: 4,
        missedQuestions: [MISSED_QUESTION],
        readingSpeedWeeks: WEEKS.map((week, index) => ({ ...week, wordsPerMinute: index === WEEKS.length - 1 ? 100 : null })),
        tagAccuracy: expect.any(Array),
        weakestTagId: 3,
      })
      expect(result.value.tagAccuracy.map((item) => [item.tag.name, item.questionCount, item.accuracyPercent])).toEqual([
        ["tag-1", 9, 89],
        ["tag-2", 8, 88],
        ["tag-3", 7, 14],
        ["tag-4", 6, 83],
        ["tag-5", 5, 80],
        ["tag-6", 4, 75],
        ["tag-7", 3, 67],
        ["tag-8", 2, 0],
      ])
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(repo.learningRecordRepository.summarizeAccuracyByTag).toHaveBeenCalledWith(USER.id)
      expect(repo.learningRecordRepository.findFirstReadingSpeedAttempts).toHaveBeenCalledWith(USER.id, { from: "2026-07-20", to: "2026-10-11" })
      expect(repo.learningRecordRepository.findMissedQuestions).toHaveBeenCalledWith(USER.id, 10)
    })

    it("契約が無くても全員 Pro の期間なら、本人の記録を返す", async () => {
      const repo = setup("free")

      const result = await getDetailedAnalytics(USER.id, repo, { now: FIXED_NOW, promoProUntil: new Date("2026-10-31T15:00:00.000Z") })

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value).toEqual({
        canSeeDetailedAnalytics: true,
        missedQuestionCount: 0,
        missedQuestions: [],
        readingSpeedWeeks: WEEKS.map((week) => ({ ...week, wordsPerMinute: null })),
        tagAccuracy: [],
        weakestTagId: null,
      })
      expect(repo.learningRecordRepository.summarizeAccuracyByTag).toHaveBeenCalledWith(USER.id)
    })

    it("Free なら本人の記録を読まずに、今日と直近 12 週に当てた見本を返す", async () => {
      const repo = setup("free")

      const result = await getDetailedAnalytics(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({ ok: true, value: { ...buildDetailedAnalyticsSample({ today: TODAY, weeks: WEEKS }), canSeeDetailedAnalytics: false } })
      expect(repo.learningRecordRepository.summarizeAccuracyByTag).not.toHaveBeenCalled()
      expect(repo.learningRecordRepository.findFirstReadingSpeedAttempts).not.toHaveBeenCalled()
      expect(repo.learningRecordRepository.findMissedQuestions).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("ユーザーが居なければ 401 を返し、記録を読まない", async () => {
      const repo = setup("pro")
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getDetailedAnalytics(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(false)
      if (result.ok) return
      expect(result.error.statusCode).toBe(401)
      expect(repo.learningRecordRepository.summarizeAccuracyByTag).not.toHaveBeenCalled()
    })

    it("repository の想定外のエラーはそのまま伝える", async () => {
      const repo = setup("pro")
      repo.learningRecordRepository.findMissedQuestions.mockRejectedValue(new Error("db down"))

      await expect(getDetailedAnalytics(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })).rejects.toThrow("db down")
    })
  })
})

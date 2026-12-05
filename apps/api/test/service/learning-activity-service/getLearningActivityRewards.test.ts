import { getLearningActivityRewards } from "../../../src/service/learning-activity-service"

import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, TODAY, USER } from "./fixtures"

const setup = () => {
  const learningRecordRepository = createMockLearningRecordRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return { learningRecordRepository, userRepository }
}

const READING_SUBMISSION = { attemptId: 11, kind: "reading_submission" } as const

const VOCABULARY_REVIEW = { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" } as const

const SUBMITTED_AT = new Date("2026-12-04T02:00:00.000Z")

describe("getLearningActivityRewards", () => {
  describe("正常系", () => {
    it("初めての問題の提出に XP と内訳、連続日数を返し、記録を primary から読む", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 3,
        isFirstSubmission: true,
        studyDate: TODAY,
        submittedAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-02", "2026-12-03", TODAY])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          path: { completedTiles: [] },
          streak: { current: 3, isFirstOfDay: true },
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "reading_first_submission" },
              { amount: 15, count: 3, kind: "reading_correct_answers" },
            ],
            earned: 25,
          },
        },
      })
      expect(repo.learningRecordRepository.findReadingSubmissionFacts).toHaveBeenCalledWith(USER.id, 11, { fromPrimary: true })
      expect(repo.learningRecordRepository.findStudyDates).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(
        USER.id,
        { before: SUBMITTED_AT, studyDate: TODAY },
        { fromPrimary: true },
      )
    })

    it("解いたことのある問題の提出は解き直しの XP", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 2,
        isFirstSubmission: false,
        studyDate: TODAY,
        submittedAt: SUBMITTED_AT,
      })

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.xp).toEqual({
        breakdown: [
          { amount: 5, count: 1, kind: "reading_repeat_submission" },
          { amount: 4, count: 2, kind: "reading_correct_answers" },
        ],
        earned: 9,
      })
    })

    it("同じ日にそれより前の活動があれば、その日の最初ではない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 1,
        isFirstSubmission: false,
        studyDate: TODAY,
        submittedAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.hasActivityBefore.mockResolvedValue(true)

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(false)
    })

    it("昨日の提出の結果を今日開いたときは、その日の最初と言わず、前の活動も調べない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 2,
        isFirstSubmission: true,
        studyDate: "2026-12-03",
        submittedAt: new Date("2026-12-03T02:00:00.000Z"),
      })

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(false)
      expect(repo.learningRecordRepository.hasActivityBefore).not.toHaveBeenCalled()
    })

    it.each([
      ["Asia/Tokyo では今日（2026-12-04）の活動なので、その日の最初", "Asia/Tokyo", true],
      ["UTC ではまだ 2026-12-03 なので、今日の活動ではない", "UTC", false],
    ])("今日はユーザーのタイムゾーンで決める（日付の境目。now = 2026-12-03T15:30Z）: %s", async (_label, timezone, expected) => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone })
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 0,
        isFirstSubmission: true,
        studyDate: TODAY,
        submittedAt: new Date("2026-12-03T15:10:00.000Z"),
      })

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: new Date("2026-12-03T15:30:00.000Z") })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(expected)
    })

    it("保存された単語帳の答えは 1 XP で、答えを client_review_id で primary から引く", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({
        reviewId: 501,
        studyDate: TODAY,
        createdAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([TODAY])

      const result = await getLearningActivityRewards(USER.id, VOCABULARY_REVIEW, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          path: { completedTiles: [] },
          streak: { current: 1, isFirstOfDay: true },
          xp: { breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 },
        },
      })
      expect(repo.learningRecordRepository.findVocabularyReviewFacts).toHaveBeenCalledWith(
        USER.id,
        VOCABULARY_REVIEW.clientReviewId,
        { fromPrimary: true },
      )
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(
        USER.id,
        { before: SUBMITTED_AT, studyDate: TODAY },
        { fromPrimary: true },
      )
    })
  })

  describe("異常系", () => {
    it("保存されなかった単語帳の答えは XP 0 で、その日の最初でもない。連続日数は記録から返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-03", TODAY])

      const result = await getLearningActivityRewards(USER.id, VOCABULARY_REVIEW, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: { path: { completedTiles: [] }, streak: { current: 2, isFirstOfDay: false }, xp: { breakdown: [], earned: 0 } },
      })
      expect(repo.learningRecordRepository.hasActivityBefore).not.toHaveBeenCalled()
    })

    it("提出済みの挑戦が見つからなければ NOT_FOUND（404）", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(404)
        expect(result.error.type).toBe("NOT_FOUND")
      }
    })

    it("ユーザーが削除されていれば UNAUTHORIZED（401）で、記録を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.learningRecordRepository.findReadingSubmissionFacts).not.toHaveBeenCalled()
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockRejectedValue(new Error("Database connection failed"))

      await expect(getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })).rejects.toThrow()
    })
  })
})

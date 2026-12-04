import { getLearningActivityRewards } from "../../../src/service/learning-activity-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, TODAY, USER } from "./fixtures"

const setup = () => {
  const learningPathRepository = createMockLearningPathRepository()
  const learningRecordRepository = createMockLearningRecordRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return { learningPathRepository, learningRecordRepository, userRepository }
}

const READING_SUBMISSION = { attemptId: 11, kind: "reading_submission" } as const

const VOCABULARY_REVIEW = { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" } as const

const SUBMITTED_AT = new Date("2026-12-04T02:00:00.000Z")

/**
 * 今日の初めての問題の提出で 1 問正解（10 + 5 XP）
 */
const READING_FACTS = { correctCount: 1, isFirstSubmission: true, studyDate: TODAY, submittedAt: SUBMITTED_AT }

/**
 * 準備運動の 5 マスを埋めた記録。最後の読解のマスだけを lastReadingAttemptId の挑戦が埋めた
 */
/**
 * 活動なしで埋めた単語のマス（今日の分が 0 枚だった）
 */
const buildAutoCompletion = (overrides: Parameters<typeof buildPathCompletion>[0]) =>
  buildPathCompletion({ passageId: null, readingAttemptId: null, tileKind: "vocabulary", vocabularyReviewId: null, ...overrides })

const buildWarmupCompletions = ({ lastReadingAttemptId }: { lastReadingAttemptId: number }) =>
  ["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"].map((tileKey, index) =>
    buildPathCompletion({
      id: index + 1,
      completedAt: new Date(Date.UTC(2026, 11, 4, index)),
      passageId: null,
      readingAttemptId: tileKey === "warmup.reading-3" ? lastReadingAttemptId : null,
      tileKey,
      tileKind: tileKey.includes("vocabulary") ? "vocabulary" : "reading",
    }))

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

    it("提出で埋まったマスがあれば、マスとユニットの名前を返す。ユニットの途中なら XP は変わらない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([buildPathCompletion({ readingAttemptId: 11 })])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path).toEqual({
        completedTiles: [{ isUnitCompleted: false, key: "warmup.reading-1", title: "読解を 1 問", unitTitle: "準備運動" }],
      })
      expect(result.ok && result.value.xp.earned).toBe(15)
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
    })

    it("提出に続けて活動なしで埋めた単語のマス（同じ時刻）も、マスの順に返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, completedAt: SUBMITTED_AT, readingAttemptId: 11 }),
        buildAutoCompletion({ id: 2, completedAt: SUBMITTED_AT, tileKey: "warmup.vocabulary-1" }),
      ])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles.map((tile) => tile.key)).toEqual(["warmup.reading-1", "warmup.vocabulary-1"])
      expect(result.ok && result.value.xp.earned).toBe(15)
    })

    it("提出の前に活動なしで埋めた単語のマス（今日の分が 0 枚で現在地にあった）も、提出で埋めたマスより前に返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, readingAttemptId: 10 }),
        buildPathCompletion({ id: 3, completedAt: SUBMITTED_AT, readingAttemptId: 11, tileKey: "warmup.reading-2" }),
        buildAutoCompletion({ id: 2, completedAt: SUBMITTED_AT, tileKey: "warmup.vocabulary-1" }),
      ])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles.map((tile) => tile.key)).toEqual(["warmup.vocabulary-1", "warmup.reading-2"])
    })

    it("提出で埋めたマスが無くても、提出の時刻に活動なしで埋めた単語のマスを返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, readingAttemptId: 10 }),
        buildAutoCompletion({ id: 2, completedAt: SUBMITTED_AT, tileKey: "warmup.vocabulary-1" }),
      ])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles.map((tile) => tile.key)).toEqual(["warmup.vocabulary-1"])
    })

    it("ユニットの最後のマスを埋めた提出は、ユニットの完了と、XP の内訳の最後に unit_completed の 20 を返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue(buildWarmupCompletions({ lastReadingAttemptId: 11 }))

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([
        { isUnitCompleted: true, key: "warmup.reading-3", title: "仕上げの 1 問", unitTitle: "準備運動" },
      ])
      expect(result.ok && result.value.xp).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "reading_first_submission" },
          { amount: 5, count: 1, kind: "reading_correct_answers" },
          { amount: 20, count: 1, kind: "unit_completed" },
        ],
        earned: 35,
      })
    })

    it("同じ活動で埋めた 2 マスでユニットが終わったら、ユニットの完了は定義の順で最後のマスにだけ付け、XP の 20 は 1 回", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, completedAt: new Date("2026-12-03T01:00:00.000Z"), readingAttemptId: 8 }),
        buildPathCompletion({ id: 2, completedAt: new Date("2026-12-03T02:00:00.000Z"), readingAttemptId: null, tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", vocabularyReviewId: 400 }),
        buildPathCompletion({ id: 3, completedAt: new Date("2026-12-03T03:00:00.000Z"), readingAttemptId: 9, tileKey: "warmup.reading-2" }),
        buildAutoCompletion({ id: 4, completedAt: SUBMITTED_AT, tileKey: "warmup.vocabulary-2" }),
        buildPathCompletion({ id: 5, completedAt: SUBMITTED_AT, passageId: null, readingAttemptId: 11, tileKey: "warmup.reading-3" }),
      ])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles.map((tile) => [tile.key, tile.isUnitCompleted])).toEqual([
        ["warmup.vocabulary-2", false],
        ["warmup.reading-3", true],
      ])
      expect(result.ok && result.value.xp.breakdown.filter((item) => item.kind === "unit_completed")).toEqual([
        { amount: 20, count: 1, kind: "unit_completed" },
      ])
    })

    it("単語帳の答えで埋まったマスは、答えの ID で引く", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({ reviewId: 501, studyDate: TODAY, createdAt: SUBMITTED_AT })
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, readingAttemptId: 10 }),
        buildPathCompletion({
          id: 2,
          completedAt: SUBMITTED_AT,
          passageId: null,
          readingAttemptId: null,
          tileKey: "warmup.vocabulary-1",
          tileKind: "vocabulary",
          vocabularyReviewId: 501,
        }),
      ])

      const result = await getLearningActivityRewards(USER.id, VOCABULARY_REVIEW, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path.completedTiles).toEqual([
        { isUnitCompleted: false, key: "warmup.vocabulary-1", title: "単語帳を 1 回", unitTitle: "準備運動" },
      ])
      expect(result.ok && result.value.xp.earned).toBe(1)
    })
  })

  describe("異常系", () => {
    it("ほかの提出で埋まったマス・ほかの時刻に活動なしで埋めたマスは返さない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, readingAttemptId: 10 }),
        buildAutoCompletion({ id: 2, completedAt: new Date(SUBMITTED_AT.getTime() - 1), tileKey: "warmup.vocabulary-1" }),
      ])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path).toEqual({ completedTiles: [] })
    })

    it("単語帳の答えで埋めたマスが無ければ、同じ時刻の活動なしのマスがあっても返さない（答えの時刻は記録に無い）", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({ reviewId: 501, studyDate: TODAY, createdAt: SUBMITTED_AT })
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, readingAttemptId: 10 }),
        buildAutoCompletion({ id: 2, completedAt: SUBMITTED_AT, tileKey: "warmup.vocabulary-1" }),
      ])

      const result = await getLearningActivityRewards(USER.id, VOCABULARY_REVIEW, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path).toEqual({ completedTiles: [] })
    })

    it("定義から消えたキーのマスは返さない（ユニットの完了も付けない）", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue(READING_FACTS)
      repo.learningPathRepository.findCompletions.mockResolvedValue([buildPathCompletion({ readingAttemptId: 11, tileKey: "removed.reading-9" })])

      const result = await getLearningActivityRewards(USER.id, READING_SUBMISSION, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.path).toEqual({ completedTiles: [] })
      expect(result.ok && result.value.xp.earned).toBe(15)
    })

    it("保存されなかった単語帳の答えは XP 0 で、その日の最初でもない。連続日数は記録から返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-03", TODAY])

      const result = await getLearningActivityRewards(USER.id, VOCABULARY_REVIEW, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: { path: { completedTiles: [] }, streak: { current: 2, isFirstOfDay: false }, xp: { breakdown: [], earned: 0 } },
      })
      expect(repo.learningRecordRepository.hasActivityBefore).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.findCompletions).not.toHaveBeenCalled()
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

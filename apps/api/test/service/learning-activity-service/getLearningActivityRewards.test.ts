import type { XpActivityCounts } from "../../../src/repository"
import { getLearningActivityRewards } from "../../../src/service/learning-activity-service"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildStreakRescue, createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission, createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"

import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, TODAY, USER } from "./fixtures"

/**
 * getLearningActivityRewards に渡す repo の mock を作る。ユーザーは居て、文法の目録は fixture の公開した章（alpha）
 */
const setup = () => {
  const learningRecordRepository = createMockLearningRecordRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return {
    grammarContentRepository: createMockGrammarContentRepository(),
    learningRecordRepository,
    streakRescueRepository: createMockStreakRescueRepository(),
    userRepository,
    weeklyMissionRepository: createMockWeeklyMissionRepository(),
  }
}

const READING_SUBMISSION = { attemptId: 11, kind: "reading_submission" } as const

const VOCABULARY_REVIEW = { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" } as const

const SUBMITTED_AT = new Date("2026-12-04T02:00:00.000Z")

const GRAMMAR_SECTION_COMPLETION = { clientActivityId: "5b1f2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f", kind: "grammar_section_completion" } as const

const GRAMMAR_TEST_SUBMISSION = { clientActivityId: "7c2d3e4f-2b3c-4d5e-9f0a-1b2c3d4e5f60", kind: "grammar_test_submission" } as const

/**
 * 今日の章末テストの採点（活動 ID 41）の事実を、正答数・初めての採点か・前の最高点を指定して作る
 */
const buildGrammarTestFacts = (overrides: { correctCount: number; isFirstSubmission: boolean; previousBestCorrectCount: number | null }) => ({
  activityId: 41,
  studyDate: TODAY,
  createdAt: SUBMITTED_AT,
  ...overrides,
})

/**
 * 今日の節 passive-voice.basics の完了（活動 ID 31）の事実を、1 回目の正解の数を指定して作る
 */
const buildGrammarFacts = (completedCorrectCount: number | null) => ({
  activityId: 31,
  completedCorrectCount,
  kind: "complete" as const,
  sectionKey: "passive-voice.basics",
  studyDate: TODAY,
  createdAt: SUBMITTED_AT,
})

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

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [] },
          streak: { current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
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

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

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

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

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

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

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

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: new Date("2026-12-03T15:30:00.000Z") })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(expected)
    })

    it("記録の study_date と比べる今日は、primary から読んだタイムゾーンで決める（変えた直後に read replica の遅れで記録と今日の日付がずれないように）", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 0,
        isFirstSubmission: true,
        studyDate: "2026-12-03",
        submittedAt: new Date("2026-12-03T15:10:00.000Z"),
      })

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: new Date("2026-12-03T15:30:00.000Z") })

      expect(repo.userRepository.findById.mock.calls).toEqual([[USER.id, { fromPrimary: true }]])
      expect(result.ok && result.value.streak.isFirstOfDay).toBe(true)
    })

    it("保存された単語帳の答えは 1 XP で、答えを client_review_id で primary から引く", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({
        studyDate: TODAY,
        createdAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([TODAY])

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [] },
          streak: { current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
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

    it("文法の節を初めて完了させた活動は、節の完了と 1 回目の正解の XP で、活動を client_activity_id で primary から引く", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue(buildGrammarFacts(2))
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([TODAY])

      const result = await getLearningActivityRewards({ activity: GRAMMAR_SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [] },
          streak: { current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
          xp: {
            breakdown: [
              { amount: 5, count: 1, kind: "grammar_section_completed" },
              { amount: 4, count: 2, kind: "grammar_section_correct_answers" },
            ],
            earned: 9,
          },
        },
      })
      expect(repo.learningRecordRepository.findGrammarActivityFacts).toHaveBeenCalledWith(USER.id, GRAMMAR_SECTION_COMPLETION.clientActivityId, { fromPrimary: true })
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(USER.id, { before: SUBMITTED_AT, studyDate: TODAY }, { fromPrimary: true })
    })

    it("完了済みの節をもう一度完了した活動（節を完了させていない）は XP 0 で、その日の最初かは活動の時刻で決める", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue(buildGrammarFacts(null))
      repo.learningRecordRepository.hasActivityBefore.mockResolvedValue(true)

      const result = await getLearningActivityRewards({ activity: GRAMMAR_SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ ok: true, value: { streak: { isFirstOfDay: false }, xp: { breakdown: [], earned: 0 } } })
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(USER.id, { before: SUBMITTED_AT, studyDate: TODAY }, { fromPrimary: true })
    })

    it("章末テストの初めての採点は、完了の 10 と正解 1 問につき 2 の XP で、採点を client_activity_id で primary から引く", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarTestSubmissionFacts.mockResolvedValue(buildGrammarTestFacts({ correctCount: 7, isFirstSubmission: true, previousBestCorrectCount: null }))
      repo.learningRecordRepository.findStudyDates.mockResolvedValue([TODAY])

      const result = await getLearningActivityRewards({ activity: GRAMMAR_TEST_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [] },
          streak: { current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] },
          weeklyMission: null,
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "grammar_test_completed" },
              { amount: 14, count: 7, kind: "grammar_test_correct_answers" },
            ],
            earned: 24,
          },
        },
      })
      expect(repo.learningRecordRepository.findGrammarTestSubmissionFacts).toHaveBeenCalledWith(USER.id, GRAMMAR_TEST_SUBMISSION.clientActivityId, { fromPrimary: true })
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(USER.id, { before: SUBMITTED_AT, studyDate: TODAY }, { fromPrimary: true })
    })

    it("章末テストの 2 回目で最高点を上回らなければ XP 0", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarTestSubmissionFacts.mockResolvedValue(buildGrammarTestFacts({ correctCount: 7, isFirstSubmission: false, previousBestCorrectCount: 7 }))

      const result = await getLearningActivityRewards({ activity: GRAMMAR_TEST_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ ok: true, value: { xp: { breakdown: [], earned: 0 } } })
    })
  })

  describe("異常系", () => {
    it.each([
      ["節の完了", GRAMMAR_SECTION_COMPLETION],
      ["章末テストの採点", GRAMMAR_TEST_SUBMISSION],
    ])("文法の活動（%s）が見つからなければ NOT_FOUND（404）", async (_label, activity) => {
      const repo = setup()

      const result = await getLearningActivityRewards({ activity, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
    })

    it("保存されなかった単語帳の答えは XP 0 で、その日の最初でもない。連続日数は記録から返す", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-03", TODAY])

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          levelUp: null,
          path: { completedTiles: [] },
          streak: { current: 2, earnedRescue: false, isFirstOfDay: false, milestone: null, rescuedDates: [] },
          weeklyMission: null,
          xp: { breakdown: [], earned: 0 },
        },
      })
      expect(repo.learningRecordRepository.hasActivityBefore).not.toHaveBeenCalled()
    })

    it("提出済みの挑戦が見つからなければ NOT_FOUND（404）", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(404)
        expect(result.error.type).toBe("NOT_FOUND")
      }
    })

    it("ユーザーが削除されていれば UNAUTHORIZED（401）で、記録を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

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

      await expect(getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })).rejects.toThrow()
    })
  })
})

/**
 * TODAY は 2026-12-04
 */
describe("getLearningActivityRewards（連続日数の救済）", () => {
  const SEVEN_DAYS = ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", TODAY]

  /**
   * 提出した挑戦（解き直し・0 問正解）の事実を返す repo の mock を作る。isFirstOfDay で、その日の最初の活動かを決める
   */
  const setupReadingSubmission = ({ isFirstOfDay, studyDate = TODAY }: { isFirstOfDay: boolean; studyDate?: string }) => {
    const repo = setup()
    repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
      correctCount: 0,
      isFirstSubmission: false,
      studyDate,
      submittedAt: SUBMITTED_AT,
    })
    repo.learningRecordRepository.hasActivityBefore.mockResolvedValue(!isFirstOfDay)
    return repo
  }

  describe("正常系", () => {
    it("今日の最初の活動で昨日が救済の日なら、救済込みの連続日数とお休みにした日を返し、救済の行を primary から読む", async () => {
      const repo = setupReadingSubmission({ isFirstOfDay: true })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-01", "2026-12-02", TODAY])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ usedOn: "2026-12-03" })])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({
        ok: true,
        value: { streak: { current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: ["2026-12-03"] } },
      })
      expect(repo.streakRescueRepository.findByUserId).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
    })

    it("今日の最初の活動で連続 7 日になり今日増えた救済があれば、earnedRescue と節目の 7 を返す", async () => {
      const repo = setupReadingSubmission({ isFirstOfDay: true })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(SEVEN_DAYS)
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: TODAY })])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({
        ok: true,
        value: { streak: { current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: [] } },
      })
    })
  })

  describe("異常系", () => {
    it("今日の 2 回目の活動は、救済が増えた日・節目・お休みにした日を知らせない（連続日数は救済込み）", async () => {
      const repo = setupReadingSubmission({ isFirstOfDay: false })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(SEVEN_DAYS.filter((date) => date !== "2026-12-03"))
      repo.streakRescueRepository.findByUserId.mockResolvedValue([
        buildStreakRescue({ id: 1, usedOn: "2026-12-03" }),
        buildStreakRescue({ id: 2, earnedOn: TODAY }),
      ])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({
        ok: true,
        value: { streak: { current: 6, earnedRescue: false, isFirstOfDay: false, milestone: null, rescuedDates: [] } },
      })
    })

    it("今日増えたのが週のミッションの救済だけなら、earnedRescue は false（連続日数のごほうびとして知らせない）", async () => {
      const repo = setupReadingSubmission({ isFirstOfDay: true })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-02", "2026-12-03", TODAY])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: TODAY, reason: "weekly_mission" })])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({
        ok: true,
        value: { streak: { current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] } },
      })
    })

    it("昨日の活動の結果を今日開いたときも知らせない", async () => {
      const repo = setupReadingSubmission({ isFirstOfDay: true, studyDate: "2026-12-03" })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(SEVEN_DAYS.slice(0, 6))
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ earnedOn: "2026-12-03" })])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({
        ok: true,
        value: { streak: { current: 6, earnedRescue: false, isFirstOfDay: false, milestone: null, rescuedDates: [] } },
      })
    })
  })
})

/**
 * TODAY（2026-12-04）は金曜で、週は 2026-11-30（月）〜 2026-12-06（日）
 */
describe("getLearningActivityRewards（週のミッション）", () => {
  const WEEK_START = "2026-11-30"

  /**
   * 今日の提出（挑戦 11）の事実を返す repo の mock を作る
   */
  const setupReadingSubmission = (studyDate = TODAY) => {
    const repo = setup()
    repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
      correctCount: 0,
      isFirstSubmission: false,
      studyDate,
      submittedAt: SUBMITTED_AT,
    })
    return repo
  }

  describe("正常系", () => {
    it("この活動で今週のミッションを達成していれば、救済が増えたかを返し、今週の行を primary から読む", async () => {
      const repo = setupReadingSubmission()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "reading_submission:11",
        completedAt: SUBMITTED_AT,
        rescueEarned: true,
        weekStart: WEEK_START,
      }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toEqual({ rescueEarned: true })
      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, WEEK_START, { fromPrimary: true })
    })

    it("救済が上限で増えなかった達成は rescueEarned が false", async () => {
      const repo = setupReadingSubmission()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "reading_submission:11",
        completedAt: SUBMITTED_AT,
        rescueEarned: false,
        weekStart: WEEK_START,
      }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toEqual({ rescueEarned: false })
    })

    it("先週の活動の報酬を今週読むと、先週の行で決める（週は活動の学習日で決める）", async () => {
      const repo = setupReadingSubmission("2026-11-27")
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "reading_submission:11",
        completedAt: new Date("2026-11-27T02:00:00.000Z"),
        rescueEarned: true,
        weekStart: "2026-11-23",
      }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toEqual({ rescueEarned: true })
      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, "2026-11-23", { fromPrimary: true })
    })
  })

  describe("異常系", () => {
    it("同じ週のほかの活動で達成していれば null", async () => {
      const repo = setupReadingSubmission()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: "reading_submission:12",
        completedAt: SUBMITTED_AT,
        rescueEarned: true,
        weekStart: WEEK_START,
      }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toBeNull()
    })

    it("種類の違う活動の ID が同じでも null（キーは種類と ID で比べる）", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({ studyDate: TODAY, createdAt: SUBMITTED_AT })
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({
        completedActivityKey: `grammar_section_completion:${VOCABULARY_REVIEW.clientReviewId}`,
        completedAt: SUBMITTED_AT,
        rescueEarned: true,
        weekStart: WEEK_START,
      }))

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toBeNull()
    })

    it.each([
      ["今週の行が無い", null],
      ["今週の行が未達成", buildWeeklyMission({ weekStart: WEEK_START })],
    ])("%s なら null", async (_label, mission) => {
      const repo = setupReadingSubmission()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(mission)

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toBeNull()
    })

    it("保存されなかった単語帳の答えは null で、週のミッションの行を読まない", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.weeklyMission).toBeNull()
      expect(repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
    })
  })
})

describe("getLearningActivityRewards（レベル）", () => {
  const EARLIER = new Date("2026-12-01T00:00:00.000Z")

  const LATER = new Date("2026-12-05T00:00:00.000Z")

  /**
   * この活動（初めての問題の提出・3 問正解で 25 XP）だけの、読解の初めての提出の数
   */
  const THIS_READING_SUBMISSION = { correctCount: 3, submissionCount: 1 }

  /**
   * 活動の時刻までの XP の元の数を作る。overrides で数を変え、ほかは 0
   */
  const buildXpCountsUntil = (overrides: Partial<XpActivityCounts>): XpActivityCounts => ({
    grammarSections: { completedCount: 0, firstCorrectCount: 0 },
    grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
    readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
    readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
    vocabularyReviewCount: 0,
    ...overrides,
  })

  /**
   * 今日の初めての問題の提出（挑戦 11・3 問正解で 25 XP）の事実を返す repo の mock を作る
   */
  const setupReadingSubmission = () => {
    const repo = setup()
    repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
      correctCount: 3,
      isFirstSubmission: true,
      studyDate: TODAY,
      submittedAt: SUBMITTED_AT,
    })
    return repo
  }

  describe("正常系", () => {
    it("境目をまたぐ活動は上がった先のレベルを返し、累計を活動の時刻までの記録で primary から数える", async () => {
      const repo = setupReadingSubmission()
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue(buildXpCountsUntil({ readingFirstSubmissions: THIS_READING_SUBMISSION, vocabularyReviewCount: 5 }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      /**
       * 活動の前は 30 − 25 = 5 XP（Lv 1）、後は 30 XP（Lv 2）
       */
      expect(result.ok && result.value.levelUp).toBe(2)
      expect(repo.learningRecordRepository.countXpActivitiesUntil).toHaveBeenCalledWith(USER.id, SUBMITTED_AT, { fromPrimary: true })
      expect(repo.learningRecordRepository.findPathCompletions).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
    })

    it("累計がちょうど境目になった単語帳の答えで上がる（境界値）", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({ studyDate: TODAY, createdAt: SUBMITTED_AT })
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue(buildXpCountsUntil({ vocabularyReviewCount: 20 }))

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.levelUp).toBe(2)
    })

    it("活動の時刻ちょうどまでに終えたユニットの完了の XP を累計に入れる", async () => {
      const repo = setupReadingSubmission()
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue(buildXpCountsUntil({ readingFirstSubmissions: THIS_READING_SUBMISSION, vocabularyReviewCount: 15 }))
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue([
        { completedAt: EARLIER, tileKey: "alpha.one" },
        { completedAt: EARLIER, tileKey: "alpha.two" },
        { completedAt: SUBMITTED_AT, tileKey: "alpha.test" },
      ])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      /**
       * 累計は 25 + 15 + ユニット 20 = 60 XP（Lv 3）、活動の前は 35 XP（Lv 2）
       */
      expect(result.ok && result.value.levelUp).toBe(3)
    })
  })

  describe("異常系", () => {
    it("境目をまたがない活動は null（活動の前の累計がちょうど境目のときも）", async () => {
      const repo = setupReadingSubmission()
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue(buildXpCountsUntil({ readingFirstSubmissions: THIS_READING_SUBMISSION, vocabularyReviewCount: 20 }))

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      /**
       * 活動の前は 20 XP、後は 45 XP で、どちらも Lv 2
       */
      expect(result.ok && result.value.levelUp).toBeNull()
    })

    it("活動の後に埋めたマスで終わったユニットは累計に入れない", async () => {
      const repo = setupReadingSubmission()
      repo.learningRecordRepository.countXpActivitiesUntil.mockResolvedValue(buildXpCountsUntil({ readingFirstSubmissions: THIS_READING_SUBMISSION, vocabularyReviewCount: 15 }))
      repo.learningRecordRepository.findPathCompletions.mockResolvedValue([
        { completedAt: EARLIER, tileKey: "alpha.one" },
        { completedAt: EARLIER, tileKey: "alpha.two" },
        { completedAt: LATER, tileKey: "alpha.test" },
      ])

      const result = await getLearningActivityRewards({ activity: READING_SUBMISSION, userId: USER.id }, repo, { now: FIXED_NOW })

      /**
       * ユニットを入れないので累計は 40 XP（Lv 2）、活動の前は 15 XP（Lv 1）
       */
      expect(result.ok && result.value.levelUp).toBe(2)
    })

    it("XP を得なかった活動（完了済みの節をもう一度完了した）は、累計を数えずに null", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarActivityFacts.mockResolvedValue(buildGrammarFacts(null))

      const result = await getLearningActivityRewards({ activity: GRAMMAR_SECTION_COMPLETION, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.levelUp).toBeNull()
      expect(repo.learningRecordRepository.countXpActivitiesUntil).not.toHaveBeenCalled()
    })

    it("保存されなかった単語帳の答えは、累計を数えずに null", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards({ activity: VOCABULARY_REVIEW, userId: USER.id }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.levelUp).toBeNull()
      expect(repo.learningRecordRepository.countXpActivitiesUntil).not.toHaveBeenCalled()
    })
  })
})

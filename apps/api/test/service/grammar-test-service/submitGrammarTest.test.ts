import { createEventTracker } from "@repo/events"

import { submitGrammarTest } from "../../../src/service/grammar-test-service"
import { createTransactionRunnerExpectingNoEvents } from "../../fixture/event-tracker"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { buildPathCompletion } from "../../fixture/learning-path-repository-mock"
import { buildStreakRescue } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission } from "../../fixture/weekly-mission-repository-mock"
import { buildCatalogWithProAlpha, buildGrammarActivity } from "../grammar-progress-service/fixtures"
import { buildUserSubscription } from "../plan-service/fixtures"

import {
  ALPHA_TEST,
  buildTestActivity,
  buildTestAnswers,
  buildTestItems,
  buildTestSubmission,
  CLIENT_ACTIVITY_ID,
  createGrammarTestRepo,
  FIXED_NOW,
  TODAY,
  TX,
  USER,
} from "./fixtures"

const DEPS = { eventTracker: createEventTracker({ type: "none" }), now: FIXED_NOW, promoProUntil: null }

/**
 * 章 alpha の章末テストに、先頭の correctCount 問を正解にして答えた提出の入力を作る
 */
const buildInput = (correctCount: number, overrides: { activeSeconds?: number } = {}) => ({
  activeSeconds: overrides.activeSeconds ?? 412,
  answers: buildTestAnswers(correctCount),
  chapterKey: "alpha",
  clientActivityId: CLIENT_ACTIVITY_ID,
})

describe("submitGrammarTest", () => {
  describe("正常系", () => {
    it("初めての採点は、中身の順の答えと正誤・今日・now の採点の行を入れ、完了と最高点を書いて、初めての結果を返す", async () => {
      const repo = createGrammarTestRepo()

      const result = await submitGrammarTest({ ...buildInput(2), answers: [...buildTestAnswers(2)].reverse(), userId: USER.id }, repo, DEPS)

      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.grammarProgressRepository.findTestSubmissions).toHaveBeenCalledWith(USER.id, "alpha.test", { tx: TX })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(
        {
          activeSeconds: 412,
          answer: { items: buildTestItems(2) },
          clientActivityId: CLIENT_ACTIVITY_ID,
          correctCount: 2,
          exerciseCount: 3,
          exerciseKey: null,
          isCorrect: null,
          kind: "test",
          sectionKey: "alpha.test",
          studyDate: TODAY,
          userId: USER.id,
          createdAt: FIXED_NOW,
        },
        TX,
      )
      expect(repo.grammarProgressRepository.saveTestProgress).toHaveBeenCalledWith(
        { activityId: 200, bestCorrectCount: 2, bestExerciseCount: 3, completedAt: FIXED_NOW, sectionKey: "alpha.test", studyDate: TODAY, userId: USER.id },
        TX,
      )
      expect(result).toEqual({
        ok: true,
        value: {
          bestCorrectCount: 2,
          correctCount: 2,
          exerciseCount: 3,
          isBestPassed: false,
          isFirstSubmission: true,
          isPassed: false,
          items: ALPHA_TEST.exercises.map((exercise, index) => ({
            answer: { choiceIndex: index < 2 ? 0 : 1, type: "choice" },
            exercise,
            isCorrect: index < 2,
          })),
        },
      })
    })

    it("現在地が章末テストのマスなら、採点の活動で同じ tx でそのマスを埋める（正誤は問わない）", async () => {
      const repo = createGrammarTestRepo()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, tileKey: "alpha.one" }),
        buildPathCompletion({ id: 2, tileKey: "alpha.two" }),
      ])

      await submitGrammarTest({ ...buildInput(0), userId: USER.id }, repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, grammarActivityId: 200, tileKey: "alpha.test", tileKind: "grammar_test", userId: USER.id }],
        TX,
      )
    })

    it("2 回目で前の最高点を上回ると、新しい最高点を書いて初めてではない", async () => {
      const repo = createGrammarTestRepo()
      repo.grammarProgressRepository.findTestSubmissions.mockResolvedValue([buildTestSubmission(1, 2)])

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.saveTestProgress).toHaveBeenCalledWith(expect.objectContaining({ activityId: 200, bestCorrectCount: 3 }), TX)
      expect(result).toMatchObject({ ok: true, value: { bestCorrectCount: 3, correctCount: 3, isBestPassed: true, isFirstSubmission: false, isPassed: true } })
    })

    it("前の最高点を下回ると、前の最高点のまま書き、この採点の合格は false で最高点の合格は true のまま", async () => {
      const repo = createGrammarTestRepo()
      repo.grammarProgressRepository.findTestSubmissions.mockResolvedValue([buildTestSubmission(1, 3)])

      const result = await submitGrammarTest({ ...buildInput(1), userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.saveTestProgress).toHaveBeenCalledWith(expect.objectContaining({ bestCorrectCount: 3, bestExerciseCount: 3 }), TX)
      expect(result).toMatchObject({ ok: true, value: { bestCorrectCount: 3, correctCount: 1, isBestPassed: true, isFirstSubmission: false, isPassed: false } })
    })

    it("同じ章の採点の client_activity_id が既にあれば、書き込まずにその記録とその採点までの最高点から結果を返す（今の答えは検査しない。後の採点の最高点は入れない）", async () => {
      const repo = createGrammarTestRepo()
      const existing = buildTestActivity({ id: 1, correctCount: 2 })
      repo.grammarProgressRepository.findTestSubmissions.mockResolvedValue([buildTestSubmission(1, 2), buildTestSubmission(2, 3)])
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(existing)

      const result = await submitGrammarTest({ ...buildInput(0), answers: [], userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.saveTestProgress).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(result).toMatchObject({ ok: true, value: { bestCorrectCount: 2, correctCount: 2, isBestPassed: false, isFirstSubmission: true, isPassed: false } })
    })

    it("study_date は primary から読んだタイムゾーンで決める（変えた直後に read replica の遅れで前のタイムゾーンの日付にしない）", async () => {
      const repo = createGrammarTestRepo()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(repo.userRepository.findById.mock.calls).toEqual([[USER.id, { fromPrimary: true }]])
      expect(result.ok).toBe(true)
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ studyDate: "2026-10-10" }), TX)
      expect(repo.grammarProgressRepository.saveTestProgress).toHaveBeenCalledWith(expect.objectContaining({ studyDate: "2026-10-10" }), TX)
    })

    it("active_seconds は上限の 1,800 秒に切り詰める（境界値）", async () => {
      const repo = createGrammarTestRepo()

      await submitGrammarTest({ ...buildInput(3, { activeSeconds: 1801 }), userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ activeSeconds: 1800 }), TX)
    })

    it("ロックの後に読んだ直前の活動が now と同じ時刻なら、その 1ms 後を採点・完了・マスの時刻にし、学習日もその時刻で決める（境界値）", async () => {
      const repo = createGrammarTestRepo()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, tileKey: "alpha.one" }),
        buildPathCompletion({ id: 2, tileKey: "alpha.two" }),
      ])
      // Asia/Tokyo の 2026-10-10 23:59:59.999。1ms 後は 2026-10-11 0:00
      const now = new Date("2026-10-10T14:59:59.999Z")
      const occurredAt = new Date("2026-10-10T15:00:00.000Z")
      repo.grammarProgressRepository.findLatestActivityCreatedAt.mockResolvedValue(now)

      await submitGrammarTest({ ...buildInput(2), userId: USER.id }, repo, { ...DEPS, now })

      expect(repo.grammarProgressRepository.findLatestActivityCreatedAt).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.userRepository.lockUser.mock.invocationCallOrder[0])
        .toBeLessThan(repo.grammarProgressRepository.findLatestActivityCreatedAt.mock.invocationCallOrder[0])
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ studyDate: TODAY, createdAt: occurredAt }), TX)
      expect(repo.grammarProgressRepository.saveTestProgress).toHaveBeenCalledWith(expect.objectContaining({ completedAt: occurredAt, studyDate: TODAY }), TX)
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith([expect.objectContaining({ completedAt: occurredAt })], TX)
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ UNAUTHORIZED（401）", async () => {
      const repo = createGrammarTestRepo()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
    })

    it("章末テストが無ければ（下書き・存在しない）NOT_FOUND（404）で、何も記録しない", async () => {
      const repo = createGrammarTestRepo()

      const result = await submitGrammarTest({ ...buildInput(3), chapterKey: "beta", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it("ロックのときにユーザーが消えていれば UNAUTHORIZED（401）で、何も記録しない", async () => {
      const repo = createGrammarTestRepo()
      repo.userRepository.lockUser.mockResolvedValue(false)

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
    })

    it("答えが設問に合わなければ BAD_REQUEST（400）と details の code で、何も記録しない", async () => {
      const repo = createGrammarTestRepo()
      const answers = buildTestAnswers(3).map((item, index) => (index === 1 ? { ...item, answer: { choiceIndex: 4, type: "choice" as const } } : item))

      const result = await submitGrammarTest({ ...buildInput(3), answers, userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { details: [{ code: "invalid_answer", path: ["answers", 1] }], statusCode: 400, type: "BAD_REQUEST" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.saveTestProgress).not.toHaveBeenCalled()
    })

    it.each([
      ["確認問題の答え", buildGrammarActivity()],
      ["節の完了", buildGrammarActivity({ answer: null, exerciseKey: null, isCorrect: null, kind: "complete" })],
      ["別の章の採点", buildTestActivity({ correctCount: 1, sectionKey: "beta.test" })],
    ])("同じ client_activity_id が %s に使われていれば CONFLICT（409）で、記録しない", async (_label, existing) => {
      const repo = createGrammarTestRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(existing)

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
    })
  })
})

describe("submitGrammarTest（連続日数の救済）", () => {
  /**
   * TODAY（2026-10-11）の前の日 2026-10-10 を休んでいて、未使用の救済が 1 つある状態の repo の mock を作る
   */
  const setupRescue = () => {
    const repo = createGrammarTestRepo()
    repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", TODAY])
    repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return repo
  }

  describe("正常系", () => {
    it("採点を記録した後、同じトランザクションで採点の日の救済を処理する", async () => {
      const repo = setupRescue()

      await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 3, usedOn: "2026-10-10" }], TX)
      expect(repo.grammarProgressRepository.insertActivity.mock.invocationCallOrder[0])
        .toBeLessThan(repo.streakRescueRepository.findByUserId.mock.invocationCallOrder[0])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送は記録しないので、救済も週のミッションも処理しない", async () => {
      const repo = setupRescue()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildTestActivity({ correctCount: 3 }))

      await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
    })
  })
})

describe("submitGrammarTest（行動イベント）", () => {
  /**
   * 節のマスが採点より前（FIXED_NOW より前）に埋まっていて、現在地が章末テストのマスの repo と deps を作る。transactionRunner は、トランザクションの中でイベントを送ったら落とす
   */
  const setupEvents = () => {
    const eventTracker = new FakeEventTracker()
    const repo = { ...createGrammarTestRepo(), transactionRunner: createTransactionRunnerExpectingNoEvents(TX, eventTracker) }
    const earlier = new Date("2026-10-09T00:00:00.000Z")
    repo.learningPathRepository.findCompletions.mockResolvedValue([
      buildPathCompletion({ id: 1, completedAt: earlier, tileKey: "alpha.one" }),
      buildPathCompletion({ id: 2, completedAt: earlier, tileKey: "alpha.two" }),
    ])
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  describe("正常系", () => {
    it("章末テストのマスでユニットを終えたら、コミットの後に path_tile_completed と path_unit_completed を送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()

      const result = await submitGrammarTest({ ...buildInput(0), userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(eventTracker.inputs).toEqual([
        {
          name: "path_tile_completed",
          properties: { activity: "grammar_test_submission", tile_key: "alpha.test", tile_kind: "grammar_test", unit_key: "alpha" },
          source: "api",
          userId: USER.id,
        },
        { name: "path_unit_completed", properties: { unit_key: "alpha" }, source: "api", userId: USER.id },
      ])
    })

    it("週のミッションを達成した採点は、活動のキーと採点の時刻で達成を書き、マスのイベントの後に weekly_mission_completed を送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({ targets: { grammar: 1, reading: 1, vocabulary: 1 }, weekStart: "2026-10-05" }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 1, reading: 1, vocabulary: 1 })

      await submitGrammarTest({ ...buildInput(0), userId: USER.id }, repo, deps)

      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, "2026-10-05", { tx: TX })
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        1,
        { completedActivityKey: `grammar_test_submission:${CLIENT_ACTIVITY_ID}`, completedAt: FIXED_NOW, rescueEarned: true },
        TX,
      )
      expect(eventTracker.inputs.map((input) => input.name)).toEqual(["path_tile_completed", "path_unit_completed", "weekly_mission_completed"])
      expect(eventTracker.inputs[2]).toEqual({
        name: "weekly_mission_completed",
        properties: { rescue_earned: 1, week_start: "2026-10-05" },
        source: "api",
        userId: USER.id,
      })
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送ではイベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildTestActivity({ correctCount: 3 }))

      await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, deps)

      expect(eventTracker.inputs).toEqual([])
    })

    it("マスを埋めた後にトランザクションの中で失敗したら throw し、イベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.streakRescueRepository.findByUserId.mockRejectedValue(new Error("db down"))

      await expect(submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, deps)).rejects.toThrow("db down")
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([])
    })
  })
})

/**
 * 鍵のかかった章の 403 の形（details[0] の code と meta）
 */
const LOCKED_ERROR = {
  error: {
    details: [{ code: "grammar_chapter_locked", meta: { chapter_key: "alpha" } }],
    statusCode: 403,
    type: "FORBIDDEN",
  },
  ok: false,
}

const LOCKED_EVENT = { name: "plan_limit_reached", properties: { chapter_key: "alpha", limit: "grammar_chapter_locked" }, source: "api", userId: USER.id }

describe("submitGrammarTest（Pro の章の鍵）", () => {
  /**
   * 章 alpha の問題を Pro だけにした repo と、送ったイベントを残す deps を作る
   */
  const setupLocked = () => {
    const eventTracker = new FakeEventTracker()
    const repo = createGrammarTestRepo()
    repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  describe("正常系", () => {
    it("Pro の購読があれば、Pro の章の章末テストも採点して記録する", async () => {
      const { deps, repo } = setupLocked()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledTimes(1)
    })

    it("Free でも、Pro の間に記録した同じ client_activity_id の再送は 403 にせず、記録した正答数を返す", async () => {
      const { deps, eventTracker, repo } = setupLocked()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildTestActivity({ correctCount: 3 }))

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, deps)

      expect(result.ok && result.value.correctCount).toBe(3)
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([])
    })
  })

  describe("異常系", () => {
    it("Free で Pro の章の章末テストを出すと FORBIDDEN（403）で、何も記録せず plan_limit_reached を送る", async () => {
      const { deps, eventTracker, repo } = setupLocked()

      const result = await submitGrammarTest({ ...buildInput(3), userId: USER.id }, repo, deps)

      expect(result).toMatchObject(LOCKED_ERROR)
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([LOCKED_EVENT])
    })
  })
})

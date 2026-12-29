import { createEventTracker } from "@repo/events"

import { completeGrammarSection } from "../../../src/service/grammar-progress-service"
import { createTransactionRunnerExpectingNoEvents } from "../../fixture/event-tracker"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { buildStreakRescue } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission } from "../../fixture/weekly-mission-repository-mock"
import { buildUserSubscription } from "../plan-service/fixtures"

import {
  buildAnswer,
  buildCatalogWithProAlpha,
  buildGrammarActivity,
  buildProgress,
  CLIENT_ACTIVITY_ID,
  createGrammarProgressRepo,
  FIXED_NOW,
  TODAY,
  TX,
  USER,
} from "./fixtures"

const DEPS = { eventTracker: createEventTracker({ type: "none" }), now: FIXED_NOW, promoProUntil: null }

const INPUT = { activeSeconds: 35, clientActivityId: CLIENT_ACTIVITY_ID }

/**
 * alpha.one の 3 問のうち、alpha-choice は 1 回目に間違えて解き直し済み、残り 2 問は 1 回目で正解
 */
const READY_ANSWERS = [
  buildAnswer("alpha-choice", false, 1),
  buildAnswer("alpha-reorder", true, 2),
  buildAnswer("alpha-fill", true, 3),
  buildAnswer("alpha-choice", true, 4),
]

describe("completeGrammarSection", () => {
  describe("正常系", () => {
    it("条件を満たした初めての完了は、now の createdAt で活動を入れ、1 回目の正解の数で節を完了にし、同じ tx で現在地のマスを活動で埋める", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(
        {
          activeSeconds: 35,
          answer: null,
          clientActivityId: CLIENT_ACTIVITY_ID,
          correctCount: null,
          exerciseCount: null,
          exerciseKey: null,
          isCorrect: null,
          kind: "complete",
          sectionKey: "alpha.one",
          studyDate: TODAY,
          userId: USER.id,
          createdAt: FIXED_NOW,
        },
        TX,
      )
      expect(repo.grammarProgressRepository.markCompleted).toHaveBeenCalledWith(
        {
          activityId: 200,
          completedAt: FIXED_NOW,
          completedStudyDate: TODAY,
          correctCount: 2,
          exerciseCount: 3,
          sectionKey: "alpha.one",
          userId: USER.id,
        },
        TX,
      )
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, grammarActivityId: 200, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id }],
        TX,
      )
    })

    it("study_date は primary から読んだタイムゾーンで決める（変えた直後に read replica の遅れで前のタイムゾーンの日付にしない）", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.userRepository.findById.mock.calls).toEqual([[USER.id, { fromPrimary: true }]])
      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ studyDate: "2026-10-10" }), TX)
      expect(repo.grammarProgressRepository.markCompleted).toHaveBeenCalledWith(expect.objectContaining({ completedStudyDate: "2026-10-10" }), TX)
    })

    it("完了済みの節は条件を見ずに活動（学習時間）だけ記録し、isFirstCompletion は false", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findProgress.mockResolvedValue(
        buildProgress({ completedActivityId: 50, completedAt: FIXED_NOW, completedStudyDate: TODAY, correctCount: 2 }),
      )

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: false } })
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledTimes(1)
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
    })

    it.each([
      ["この活動が完了させた", 100, true],
      ["別の活動が完了させた（復習の完了の再送）", 50, false],
    ])("同じ client_activity_id の再送は記録しなおさず（パスのマスも埋めない）、%s なら isFirstCompletion は %s", async (_label, completedActivityId, isFirstCompletion) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ id: 100, answer: null, exerciseKey: null, isCorrect: null, kind: "complete" }),
      )
      repo.grammarProgressRepository.findProgress.mockResolvedValue(buildProgress({ completedActivityId, completedAt: FIXED_NOW, completedStudyDate: TODAY, correctCount: 2 }))

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion } })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("同時に別の完了が先に完了させていたら（markCompleted が false）、isFirstCompletion は false", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
      repo.grammarProgressRepository.markCompleted.mockResolvedValue(false)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: false } })
    })

    it("ロックの後に読んだ直前の活動が now と同じ時刻なら、その 1ms 後を活動・節の完了・マスの時刻にし、学習日もその時刻で決める（境界値）", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
      /**
       * Asia/Tokyo の 2026-10-10 23:59:59.999。1ms 後は 2026-10-11 0:00
       */
      const now = new Date("2026-10-10T14:59:59.999Z")
      const occurredAt = new Date("2026-10-10T15:00:00.000Z")
      repo.grammarProgressRepository.findLatestActivityCreatedAt.mockResolvedValue(now)

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, { ...DEPS, now })

      expect(repo.grammarProgressRepository.findLatestActivityCreatedAt).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.userRepository.lockUser.mock.invocationCallOrder[0])
        .toBeLessThan(repo.grammarProgressRepository.findLatestActivityCreatedAt.mock.invocationCallOrder[0])
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ studyDate: TODAY, createdAt: occurredAt }), TX)
      expect(repo.grammarProgressRepository.markCompleted).toHaveBeenCalledWith(
        expect.objectContaining({ completedAt: occurredAt, completedStudyDate: TODAY }),
        TX,
      )
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith([expect.objectContaining({ completedAt: occurredAt })], TX)
    })
  })

  describe("異常系", () => {
    it.each([
      ["未回答の設問がある", READY_ANSWERS.slice(0, 2)],
      ["1 回目に間違えた設問を解き直していない（境界値）", READY_ANSWERS.slice(0, 3)],
    ])("%s なら CONFLICT（409）で、何も記録しない（パスのマスも埋めない）", async (_label, answers) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(answers)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("節が無ければ NOT_FOUND（404）", async () => {
      const repo = createGrammarProgressRepo()

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "beta.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it.each([
      ["答え", buildGrammarActivity()],
      ["別の節の完了", buildGrammarActivity({ answer: null, exerciseKey: null, isCorrect: null, kind: "complete", sectionKey: "alpha.two" })],
    ])("同じ client_activity_id が %s に使われていれば CONFLICT（409）", async (_label, existing) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(existing)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
    })

    it("ユーザーが無ければ UNAUTHORIZED（401）", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
    })
  })
})

/**
 * TODAY（2026-10-11）の前の日 2026-10-10 を休んでいて、救済が 1 つある
 */
describe("completeGrammarSection（連続日数の救済）", () => {
  /**
   * 節の答えがそろい、学習した日に休んだ日（昨日）があり、未使用の救済が 1 つある状態の repo の mock を作る
   */
  const setupRescue = () => {
    const repo = createGrammarProgressRepo()
    repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
    repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", TODAY])
    repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return repo
  }

  describe("正常系", () => {
    it("完了を記録した後、同じトランザクションで完了の日の救済を処理する", async () => {
      const repo = setupRescue()

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 3, usedOn: "2026-10-10" }], TX)
      expect(repo.grammarProgressRepository.insertActivity.mock.invocationCallOrder[0])
        .toBeLessThan(repo.streakRescueRepository.findByUserId.mock.invocationCallOrder[0])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送は記録しないので、救済も週のミッションも処理しない", async () => {
      const repo = setupRescue()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ id: 100, answer: null, exerciseKey: null, isCorrect: null, kind: "complete" }),
      )

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
    })
  })
})

describe("completeGrammarSection（行動イベント）", () => {
  /**
   * 節の答えがそろった状態の repo と deps を作る。transactionRunner は、トランザクションの中でイベントを送ったら落とす
   */
  const setupEvents = () => {
    const eventTracker = new FakeEventTracker()
    const repo = { ...createGrammarProgressRepo(), transactionRunner: createTransactionRunnerExpectingNoEvents(TX, eventTracker) }
    repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  const TILE_EVENT = {
    name: "path_tile_completed",
    properties: { activity: "grammar_section_completion", tile_key: "alpha.one", tile_kind: "grammar_section", unit_key: "alpha" },
    source: "api",
    userId: USER.id,
  }

  describe("正常系", () => {
    it("現在地の節のマスを埋めたら、コミットの後に path_tile_completed を送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(eventTracker.inputs).toEqual([TILE_EVENT])
    })

    it("救済を使った完了は、マスのイベントの後に streak_rescue_used も送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", TODAY])
      repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(eventTracker.inputs).toEqual([
        TILE_EVENT,
        { name: "streak_rescue_used", properties: { rescued_date: "2026-10-10" }, source: "api", userId: USER.id },
      ])
    })

    it("週のミッションを達成した完了は、活動のキーと完了の時刻で達成を書き、救済の後に weekly_mission_completed を送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({ targets: { grammar: 1, reading: 1, vocabulary: 1 }, weekStart: "2026-10-05" }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 1, reading: 1, vocabulary: 1 })

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, "2026-10-05", { tx: TX })
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        1,
        { completedActivityKey: `grammar_section_completion:${CLIENT_ACTIVITY_ID}`, completedAt: FIXED_NOW, rescueEarned: true },
        TX,
      )
      expect(repo.streakRescueRepository.insertEarned).toHaveBeenCalledWith(USER.id, TODAY, "weekly_mission", TX)
      expect(eventTracker.inputs).toEqual([
        TILE_EVENT,
        { name: "weekly_mission_completed", properties: { rescue_earned: 1, week_start: "2026-10-05" }, source: "api", userId: USER.id },
      ])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送ではイベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ id: 100, answer: null, exerciseKey: null, isCorrect: null, kind: "complete" }),
      )

      await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(eventTracker.inputs).toEqual([])
    })

    it("条件を満たさない初めての完了（409）ではイベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue([])

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toMatchObject({ error: { statusCode: 409 }, ok: false })
      expect(eventTracker.inputs).toEqual([])
    })

    it("マスを埋めた後にトランザクションの中で失敗したら throw し、イベントを送らない（巻き戻したマスのイベントを残さない）", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.streakRescueRepository.findByUserId.mockRejectedValue(new Error("db down"))

      await expect(completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)).rejects.toThrow("db down")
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

describe("completeGrammarSection（Pro の章の鍵）", () => {
  /**
   * 章 alpha の問題を Pro だけにし、節 alpha.one を完了できる答えがある repo と、送ったイベントを残す deps を作る
   */
  const setupLocked = () => {
    const eventTracker = new FakeEventTracker()
    const repo = createGrammarProgressRepo()
    repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())
    repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue(READY_ANSWERS)
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  describe("正常系", () => {
    it("Pro の購読があれば、Pro の章の節も完了にし、現在地のマスを埋める", async () => {
      const { deps, repo } = setupLocked()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [expect.objectContaining({ tileKey: "alpha.one" })],
        TX,
      )
    })

    it("Free でも、Pro の間に記録した同じ client_activity_id の再送は 403 にせず、その活動で初めて完了したかを返す", async () => {
      const { deps, eventTracker, repo } = setupLocked()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ id: 100, answer: null, exerciseKey: null, isCorrect: null, kind: "complete" }),
      )
      repo.grammarProgressRepository.findProgress.mockResolvedValue(
        buildProgress({ completedActivityId: 100, completedAt: FIXED_NOW, completedStudyDate: TODAY, correctCount: 3 }),
      )

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { isFirstCompletion: true } })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([])
    })
  })

  describe("異常系", () => {
    it("Free で Pro の章の節を完了しようとすると FORBIDDEN（403）で、何も記録せず plan_limit_reached を送る", async () => {
      const { deps, eventTracker, repo } = setupLocked()

      const result = await completeGrammarSection({ ...INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toMatchObject(LOCKED_ERROR)
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.markCompleted).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([LOCKED_EVENT])
    })
  })
})

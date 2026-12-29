import { createEventTracker } from "@repo/events"

import { answerGrammarExercise } from "../../../src/service/grammar-progress-service"
import { createTransactionRunnerExpectingNoEvents } from "../../fixture/event-tracker"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { buildStreakRescue } from "../../fixture/streak-rescue-repository-mock"
import { buildUserSubscription } from "../plan-service/fixtures"

import {
  ALPHA_ONE,
  buildAnswer,
  buildCatalogWithProAlpha,
  buildGrammarActivity,
  CLIENT_ACTIVITY_ID,
  createGrammarProgressRepo,
  FIXED_NOW,
  TODAY,
  TX,
  USER,
} from "./fixtures"

const DEPS = { eventTracker: createEventTracker({ type: "none" }), now: FIXED_NOW, promoProUntil: null }

const CHOICE_INPUT = {
  activeSeconds: 42,
  answer: { choiceIndex: 0, type: "choice" as const },
  clientActivityId: CLIENT_ACTIVITY_ID,
  exerciseKey: "alpha-choice",
}

describe("answerGrammarExercise", () => {
  describe("正常系", () => {
    it.each([
      ["正解", 0, true],
      ["不正解", 1, false],
    ])("%s の答えを、採点した正誤と now の createdAt で記録し、進みの行を作って正誤と設問を返す", async (_label, choiceIndex, isCorrect) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue([buildAnswer("alpha-choice", isCorrect)])

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, answer: { choiceIndex, type: "choice" }, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(
        {
          activeSeconds: 42,
          answer: { choiceIndex, type: "choice" },
          clientActivityId: CLIENT_ACTIVITY_ID,
          correctCount: null,
          exerciseCount: null,
          exerciseKey: "alpha-choice",
          isCorrect,
          kind: "answer",
          sectionKey: "alpha.one",
          studyDate: TODAY,
          userId: USER.id,
          createdAt: FIXED_NOW,
        },
        TX,
      )
      expect(repo.grammarProgressRepository.insertProgressIfAbsent).toHaveBeenCalledTimes(1)
      expect(repo.grammarProgressRepository.insertProgressIfAbsent).toHaveBeenCalledWith({ exerciseCount: 3, sectionKey: "alpha.one", userId: USER.id }, TX)
      expect(repo.grammarProgressRepository.findSectionAnswers).toHaveBeenCalledWith(USER.id, "alpha.one", { tx: TX })
      expect(result).toEqual({
        ok: true,
        value: {
          answer: { choiceIndex, type: "choice" },
          completion: {
            canComplete: false,
            firstCorrectCount: isCorrect ? 1 : 0,
            retryExerciseKeys: isCorrect ? [] : ["alpha-choice"],
            unansweredExerciseKeys: ["alpha-reorder", "alpha-fill"],
          },
          exercise: ALPHA_ONE.exercises[0],
          isCorrect,
        },
      })
    })

    it("同じ client_activity_id の再送は記録しなおさず、記録した正誤を返す（今の答えの採点ではない）", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildGrammarActivity({ isCorrect: false }))

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.insertProgressIfAbsent).not.toHaveBeenCalled()
      expect(result.ok && result.value.isCorrect).toBe(false)
    })

    it("同じ client_activity_id の再送は、今の中身では採点できない答え（教材を直した後など）でも 400 にせず、記録した正誤を返す", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildGrammarActivity({ isCorrect: true }))

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, answer: { choiceIndex: 4, type: "choice" }, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(result.ok && result.value.isCorrect).toBe(true)
    })

    it("同じ client_activity_id の再送は、送り直した答えではなく記録した答えを返す（正しい答えをその答えから求めるため）", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(
        buildGrammarActivity({ answer: { text: "gets called", type: "fill_blank" }, exerciseKey: "alpha-fill", isCorrect: true }),
      )

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, answer: { text: "is called", type: "fill_blank" }, exerciseKey: "alpha-fill", sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result.ok && result.value.answer).toEqual({ text: "gets called", type: "fill_blank" })
    })

    it("study_date は primary から読んだタイムゾーンで決める（変えた直後に read replica の遅れで前のタイムゾーンの日付にしない）", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.userRepository.findById.mock.calls).toEqual([[USER.id, { fromPrimary: true }]])
      expect(result.ok).toBe(true)
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledWith(expect.objectContaining({ studyDate: "2026-10-10" }), TX)
    })

    it("active_seconds は上限の 1,800 秒に切り詰める（境界値）", async () => {
      const repo = createGrammarProgressRepo()

      await answerGrammarExercise({ ...CHOICE_INPUT, activeSeconds: 1801, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)
      await answerGrammarExercise({ ...CHOICE_INPUT, activeSeconds: 1800, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.grammarProgressRepository.insertActivity.mock.calls.map(([input]) => input.activeSeconds)).toEqual([1800, 1800])
    })
  })

  describe("異常系", () => {
    it("節が無ければ（下書き・存在しない）NOT_FOUND（404）で、何も記録しない", async () => {
      const repo = createGrammarProgressRepo()

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "beta.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it("設問がその節に無ければ NOT_FOUND（404）", async () => {
      const repo = createGrammarProgressRepo()

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, exerciseKey: "alpha-two-1", sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
    })

    it.each([
      ["形式が設問と違う", { text: "is called", type: "fill_blank" as const }],
      ["4 択の番号が範囲外", { choiceIndex: 4, type: "choice" as const }],
    ])("%s なら BAD_REQUEST（400）で、何も記録しない", async (_label, answer) => {
      const repo = createGrammarProgressRepo()

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, answer, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 400, type: "BAD_REQUEST" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(repo.grammarProgressRepository.insertProgressIfAbsent).not.toHaveBeenCalled()
    })

    it("ユーザーが無ければ UNAUTHORIZED（401）", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
    })

    it("ロックのときにユーザーが消えていれば UNAUTHORIZED（401）で、何も記録しない", async () => {
      const repo = createGrammarProgressRepo()
      repo.userRepository.lockUser.mockResolvedValue(false)

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
    })

    it.each([
      ["別の設問の答え", buildGrammarActivity({ exerciseKey: "alpha-reorder" })],
      ["別の節の答え", buildGrammarActivity({ sectionKey: "alpha.two" })],
      ["節の完了", buildGrammarActivity({ answer: null, exerciseKey: null, isCorrect: null, kind: "complete" })],
    ])("同じ client_activity_id が %s に使われていれば CONFLICT（409）で、記録しない", async (_label, existing) => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(existing)

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 409, type: "CONFLICT" }, ok: false })
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.insertActivity.mockRejectedValue(new Error("Database connection failed"))

      await expect(answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)).rejects.toThrow()
    })
  })
})

/**
 * TODAY（2026-10-11）の前の日 2026-10-10 を休んでいて、救済が 1 つある
 */
describe("answerGrammarExercise（連続日数の救済）", () => {
  /**
   * 学習した日に休んだ日（昨日）があり、未使用の救済が 1 つある状態の repo の mock を作る
   */
  const setupRescue = () => {
    const repo = createGrammarProgressRepo()
    repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", TODAY])
    repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return repo
  }

  describe("正常系", () => {
    it("答えを記録した後、同じトランザクションで答えの日の救済を処理する", async () => {
      const repo = setupRescue()

      await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 3, usedOn: "2026-10-10" }], TX)
      expect(repo.grammarProgressRepository.insertActivity.mock.invocationCallOrder[0])
        .toBeLessThan(repo.streakRescueRepository.findByUserId.mock.invocationCallOrder[0])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送は記録しないので、救済も処理しない", async () => {
      const repo = setupRescue()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildGrammarActivity({ isCorrect: true }))

      await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.markUsed).not.toHaveBeenCalled()
    })
  })
})

describe("answerGrammarExercise（行動イベント）", () => {
  /**
   * 学習した日に休んだ日（昨日）があり、未使用の救済が 1 つある状態の repo と deps を作る。transactionRunner は、トランザクションの中でイベントを送ったら落とす
   */
  const setupEvents = () => {
    const eventTracker = new FakeEventTracker()
    const repo = { ...createGrammarProgressRepo(), transactionRunner: createTransactionRunnerExpectingNoEvents(TX, eventTracker) }
    repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-09", TODAY])
    repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  describe("正常系", () => {
    it("救済を使った答えは、コミットの後に streak_rescue_used を送る（答えはマスを埋めない）", async () => {
      const { deps, eventTracker, repo } = setupEvents()

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(eventTracker.inputs).toEqual([
        { name: "streak_rescue_used", properties: { rescued_date: "2026-10-10" }, source: "api", userId: USER.id },
      ])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送ではイベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildGrammarActivity({ isCorrect: true }))

      await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(eventTracker.inputs).toEqual([])
    })

    it("救済を使った後にトランザクションの中で失敗したら throw し、イベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.grammarProgressRepository.findSectionAnswers.mockRejectedValue(new Error("db down"))

      await expect(answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)).rejects.toThrow("db down")
      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalled()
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

describe("answerGrammarExercise（Pro の章の鍵）", () => {
  /**
   * 章 alpha の問題を Pro だけにした repo と、送ったイベントを残す deps を作る
   */
  const setupLocked = () => {
    const eventTracker = new FakeEventTracker()
    const repo = createGrammarProgressRepo()
    repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo }
  }

  describe("正常系", () => {
    it("Pro の購読があれば、Pro の章の設問にも答えを記録する", async () => {
      const { deps, eventTracker, repo } = setupLocked()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(repo.grammarProgressRepository.insertActivity).toHaveBeenCalledTimes(1)
      expect(eventTracker.inputs).toEqual([])
    })

    it("Free でも、Pro の間に記録した同じ client_activity_id の再送は 403 にせず、記録した正誤を返す", async () => {
      const { deps, eventTracker, repo } = setupLocked()
      repo.grammarProgressRepository.findActivityByClientId.mockResolvedValue(buildGrammarActivity({ isCorrect: true }))

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result.ok && result.value.isCorrect).toBe(true)
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([])
    })
  })

  describe("異常系", () => {
    it("Free で Pro の章の設問に答えると FORBIDDEN（403）で、何も記録せず plan_limit_reached を送る", async () => {
      const { deps, eventTracker, repo } = setupLocked()

      const result = await answerGrammarExercise({ ...CHOICE_INPUT, sectionKey: "alpha.one", userId: USER.id }, repo, deps)

      expect(result).toMatchObject(LOCKED_ERROR)
      expect(repo.grammarProgressRepository.insertActivity).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([LOCKED_EVENT])
    })
  })
})

import { PLAN_LIMITS, type VocabularyCard } from "@repo/domain"
import { createEventTracker } from "@repo/events"

import type { TransactionContext, TransactionRunner } from "../../../src/repository"
import { reviewVocabularyCard } from "../../../src/service/vocabulary-service"
import { createTransactionRunnerExpectingNoEvents } from "../../fixture/event-tracker"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildStreakRescue, createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { buildWeeklyMission, createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"
import { createMockGrammarProgressRepository } from "../grammar-progress-service/fixtures"
import { createMockLearningRecordRepository, createMockUserGoalRepository } from "../learning-record-service/fixtures"
import { buildUserSubscription } from "../plan-service/fixtures"

import { createMockUserRepository, createMockUserSubscriptionRepository, createMockVocabularyRepository, FIXED_NOW, USER } from "./fixtures"

const TX = {} as TransactionContext

const DEPS = { eventTracker: createEventTracker({ type: "none" }), now: FIXED_NOW, promoProUntil: null }

/**
 * 渡した関数を TX で呼ぶだけの transactionRunner の mock を作る
 */
const createTransactionRunner = () => ({
  run: vi.fn(async <T>(fn: (tx: TransactionContext) => Promise<T>) => fn(TX)) as TransactionRunner["run"],
})

/**
 * テストのユーザーの見出し語 opt out of のカード（段階 1）を作る
 */
const buildCard = (overrides: Partial<VocabularyCard> = {}): VocabularyCard => ({
  id: 11,
  dueDate: "2026-10-18",
  lastReviewedAt: FIXED_NOW,
  lemma: "opt out of",
  stage: 1,
  userId: USER.id,
  createdAt: FIXED_NOW,
  updatedAt: FIXED_NOW,
  ...overrides,
})

const INPUT = { activeSeconds: 8, clientReviewId: "7f1c1f9e-3c1f-4b8a-9d55-0a4c1d2e3f40", grade: "remembered" as const, lemma: "opt out of" }

/**
 * reviewVocabularyCard に渡す repo の mock を作る。saveReview は、答えた後の段階・次に出す日のカードを返す。既定は Free（購読の行が無い）で、予定が無い
 */
const setup = () => {
  const userRepository = createMockUserRepository()
  const vocabularyRepository = createMockVocabularyRepository()
  vocabularyRepository.saveReview.mockImplementation(async (input) =>
    buildCard({ dueDate: input.dueDate, lemma: input.lemma, stage: input.stageAfter }))
  const transactionRunner = createTransactionRunner()
  const repo = {
    grammarContentRepository: createMockGrammarContentRepository(),
    grammarProgressRepository: createMockGrammarProgressRepository(),
    learningRecordRepository: createMockLearningRecordRepository(),
    streakRescueRepository: createMockStreakRescueRepository(),
    transactionRunner,
    userGoalRepository: createMockUserGoalRepository(),
    userRepository,
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
    vocabularyRepository,
    weeklyMissionRepository: createMockWeeklyMissionRepository(),
  }
  return { repo, transactionRunner, userRepository, vocabularyRepository }
}

describe("reviewVocabularyCard", () => {
  describe("正常系", () => {
    it("カードの無い見出し語で覚えたなら、段階 1・3 日後・今日の study_date で保存する（Asia/Tokyo の今日は 2026-10-15）", async () => {
      const { repo, vocabularyRepository } = setup()

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-18", lemma: "opt out of", stage: 1 } })
      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith({
        activeSeconds: 8,
        clientReviewId: INPUT.clientReviewId,
        dueDate: "2026-10-18",
        grade: "remembered",
        lemma: "opt out of",
        reviewedAt: FIXED_NOW,
        stageAfter: 1,
        stageBefore: null,
        studyDate: "2026-10-15",
        userId: USER.id,
      }, TX)
    })

    it("study_date は primary から読んだタイムゾーンで決める（変えた直後に read replica の遅れで前のタイムゾーンの日付にしない）", async () => {
      const { repo, userRepository, vocabularyRepository } = setup()
      userRepository.findById.mockResolvedValue({ ...USER, timezone: "UTC" })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(userRepository.findById.mock.calls).toEqual([[USER.id, { fromPrimary: true }]])
      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-17", lemma: "opt out of", stage: 1 } })
      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ dueDate: "2026-10-17", studyDate: "2026-10-14" }), TX)
    })

    it.each([
      [2, "forgot" as const, 0, "2026-10-16"],
      [3, "remembered" as const, 4, null],
    ])("今日の分の段階 %d のカードで %s なら段階 %d・次は %s", async (stageBefore, grade, stageAfter, dueDate) => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-15", stage: stageBefore }))

      await reviewVocabularyCard({ ...INPUT, grade, userId: USER.id }, repo, DEPS)

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ dueDate, stageAfter, stageBefore }), TX)
    })

    it("次に出す日を過ぎたカードも今日の分として保存する", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-01", stage: 1 }))

      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ dueDate: "2026-10-22", stageAfter: 2, stageBefore: 1 }), TX)
    })

    it("次に出す日が明日のカード（今日の分ではない）には保存せず、今の状態を返す（境界値。戻るボタンで古い 1 回分を答え直したとき）", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-16", stage: 0 }))

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-16", lemma: "opt out of", stage: 0 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("覚えた単語（段階 4・次に出す日なし）には保存せず、今の状態を返す", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: null, stage: 4 }))

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { dueDate: null, lemma: "opt out of", stage: 4 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("見出し語は小文字にして扱う", async () => {
      const { repo, vocabularyRepository } = setup()

      await reviewVocabularyCard({ ...INPUT, lemma: "Effect", userId: USER.id }, repo, DEPS)

      expect(vocabularyRepository.findCardByLemma).toHaveBeenCalledWith(USER.id, "effect", TX)
    })

    it.each([
      [60, 60],
      [61, 60],
    ])("見ていた秒数 %d は %d で保存する（境界値）", async (activeSeconds, saved) => {
      const { repo, vocabularyRepository } = setup()

      await reviewVocabularyCard({ ...INPUT, activeSeconds, userId: USER.id }, repo, DEPS)

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ activeSeconds: saved }), TX)
    })

    it("保存済みの client_review_id なら保存せず、そのカードの今の状態を返す", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findReviewedCard.mockResolvedValue(buildCard({ dueDate: "2026-10-20", stage: 2 }))

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-20", lemma: "opt out of", stage: 2 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、トランザクションを始めない", async () => {
      const { repo, transactionRunner, userRepository } = setup()
      userRepository.findById.mockResolvedValue(null)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401 }, ok: false })
      expect(transactionRunner.run).not.toHaveBeenCalled()
    })

    it("ロックでユーザーが見つからなければ 401 で、保存しない", async () => {
      const { repo, userRepository, vocabularyRepository } = setup()
      userRepository.lockUser.mockResolvedValue(false)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401 }, ok: false })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("カードが無く候補にも無ければ 404 で、保存しない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.hasEncounter.mockResolvedValue(false)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("トランザクションの中の答えの保存に失敗したら throw する（答えのトランザクションごと巻き戻す）", async () => {
      const { repo, transactionRunner, vocabularyRepository } = setup()
      vocabularyRepository.saveReview.mockRejectedValue(new Error("Database connection failed"))

      await expect(reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)).rejects.toThrow()
      expect(transactionRunner.run).toHaveBeenCalledTimes(1)
    })
  })
})

/**
 * Asia/Tokyo の今日（2026-10-15）の前の日 2026-10-14 を休んでいて、救済が 1 つある
 */
describe("reviewVocabularyCard（連続日数の救済）", () => {
  /**
   * 学習した日に休んだ日（昨日）があり、未使用の救済が 1 つある状態の repo の mock を作る
   */
  const setupRescue = () => {
    const context = setup()
    context.repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-13", "2026-10-15"])
    context.repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return context
  }

  describe("正常系", () => {
    it("答えを保存した後、同じトランザクションで答えの日の救済を処理する", async () => {
      const { repo, vocabularyRepository } = setupRescue()

      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, DEPS)

      expect(repo.streakRescueRepository.markUsed).toHaveBeenCalledWith([{ id: 3, usedOn: "2026-10-14" }], TX)
      expect(vocabularyRepository.saveReview.mock.invocationCallOrder[0])
        .toBeLessThan(repo.streakRescueRepository.findByUserId.mock.invocationCallOrder[0])
    })
  })

  describe("異常系", () => {
    it("保存しない答え（今日の分ではないカード・保存済みの client_review_id）では救済と週のミッションを処理しない", async () => {
      const notDue = setupRescue()
      notDue.vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-16" }))
      const reviewed = setupRescue()
      reviewed.vocabularyRepository.findReviewedCard.mockResolvedValue(buildCard())

      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, notDue.repo, DEPS)
      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, reviewed.repo, DEPS)

      expect(notDue.repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(reviewed.repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(notDue.repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
      expect(reviewed.repo.weeklyMissionRepository.findByWeek).not.toHaveBeenCalled()
    })
  })
})

describe("reviewVocabularyCard（行動イベント）", () => {
  /**
   * 学習した日に休んだ日（昨日）があり、未使用の救済が 1 つある状態の repo と deps を作る。transactionRunner は、トランザクションの中でイベントを送ったら落とす
   */
  const setupEvents = () => {
    const context = setup()
    const eventTracker = new FakeEventTracker()
    const repo = { ...context.repo, transactionRunner: createTransactionRunnerExpectingNoEvents(TX, eventTracker) }
    repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-13", "2026-10-15"])
    repo.streakRescueRepository.findByUserId.mockResolvedValue([buildStreakRescue({ id: 3, earnedOn: "2026-10-01" })])
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo, vocabularyRepository: context.vocabularyRepository }
  }

  describe("正常系", () => {
    it("救済を使った答えは、コミットの後に streak_rescue_used を送る（単語帳はマスを埋めない）", async () => {
      const { deps, eventTracker, repo } = setupEvents()

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(eventTracker.inputs).toEqual([
        { name: "streak_rescue_used", properties: { rescued_date: "2026-10-14" }, source: "api", userId: USER.id },
      ])
    })

    it("週のミッションを達成した答えは、答えのキーで達成を書き、救済のイベントの後に weekly_mission_completed を送る", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.weeklyMissionRepository.findByWeek.mockResolvedValue(buildWeeklyMission({ targets: { grammar: 0, reading: 1, vocabulary: 1 }, weekStart: "2026-10-12" }))
      repo.learningRecordRepository.countWeeklyMissionActivities.mockResolvedValue({ grammar: 0, reading: 1, vocabulary: 1 })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(repo.weeklyMissionRepository.findByWeek).toHaveBeenCalledWith(USER.id, "2026-10-12", { tx: TX })
      expect(repo.weeklyMissionRepository.markCompleted).toHaveBeenCalledWith(
        1,
        { completedActivityKey: `vocabulary_review:${INPUT.clientReviewId}`, completedAt: FIXED_NOW, rescueEarned: true },
        TX,
      )
      expect(eventTracker.inputs).toEqual([
        { name: "streak_rescue_used", properties: { rescued_date: "2026-10-14" }, source: "api", userId: USER.id },
        { name: "weekly_mission_completed", properties: { rescue_earned: 1, week_start: "2026-10-12" }, source: "api", userId: USER.id },
      ])
    })
  })

  describe("異常系", () => {
    it("保存しない答え（今日の分ではないカード・保存済みの client_review_id）ではイベントを送らない", async () => {
      const notDue = setupEvents()
      notDue.vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-16" }))
      const reviewed = setupEvents()
      reviewed.vocabularyRepository.findReviewedCard.mockResolvedValue(buildCard())

      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, notDue.repo, notDue.deps)
      await reviewVocabularyCard({ ...INPUT, userId: USER.id }, reviewed.repo, reviewed.deps)

      expect(notDue.eventTracker.inputs).toEqual([])
      expect(reviewed.eventTracker.inputs).toEqual([])
    })

    it("トランザクションの中で失敗したら throw し、イベントを送らない", async () => {
      const { deps, eventTracker, repo } = setupEvents()
      repo.streakRescueRepository.markUsed.mockRejectedValue(new Error("db down"))

      await expect(reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)).rejects.toThrow("db down")
      expect(eventTracker.inputs).toEqual([])
    })
  })
})

describe("reviewVocabularyCard（Free の単語帳の上限）", () => {
  const CARD_LIMIT = PLAN_LIMITS.vocabularyCards
  const REVIEW_LIMIT = PLAN_LIMITS.vocabularyDailyReviews

  /**
   * 今日の分の段階 1 のカード（作ってあるカードへの答え）
   */
  const DUE_CARD = buildCard({ dueDate: "2026-10-15", stage: 1 })

  /**
   * 使った数が usage の Free のユーザーの repo と deps を作る。transactionRunner は、トランザクションの中でイベントを送ったら落とす
   */
  const setupLimit = (usage: { cardCount: number; reviewedTodayCount: number }) => {
    const context = setup()
    const eventTracker = new FakeEventTracker()
    context.vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue(usage)
    const repo = { ...context.repo, transactionRunner: createTransactionRunnerExpectingNoEvents(TX, eventTracker) }
    return { deps: { eventTracker, now: FIXED_NOW, promoProUntil: null }, eventTracker, repo, vocabularyRepository: context.vocabularyRepository }
  }

  describe("正常系", () => {
    it("カードが上限の 1 枚手前なら、新しい単語の答えを保存する（境界値）", async () => {
      const { deps, repo, vocabularyRepository } = setupLimit({ cardCount: CARD_LIMIT - 1, reviewedTodayCount: 0 })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(vocabularyRepository.saveReview).toHaveBeenCalledTimes(1)
      expect(vocabularyRepository.countCardsAndTodayReviews).toHaveBeenCalledWith(USER.id, "2026-10-15", TX)
    })

    it("今日の復習が上限の 1 枚手前なら、作ってあるカードの答えを保存する（境界値）", async () => {
      const { deps, repo, vocabularyRepository } = setupLimit({ cardCount: 50, reviewedTodayCount: REVIEW_LIMIT - 1 })
      vocabularyRepository.findCardByLemma.mockResolvedValue(DUE_CARD)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(vocabularyRepository.saveReview).toHaveBeenCalledTimes(1)
    })

    it("今日の復習が上限でも、新しい単語の答えは保存する（新しい単語は 1 日の新しい単語の上限で数え、復習の上限に数えない）", async () => {
      const { deps, repo, vocabularyRepository } = setupLimit({ cardCount: 50, reviewedTodayCount: REVIEW_LIMIT })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ stageBefore: null }), TX)
    })

    it("カードが上限でも、作ってあるカードの復習は保存する", async () => {
      const { deps, repo, vocabularyRepository } = setupLimit({ cardCount: CARD_LIMIT, reviewedTodayCount: 0 })
      vocabularyRepository.findCardByLemma.mockResolvedValue(DUE_CARD)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ stageBefore: 1 }), TX)
    })

    it("上限に達していても、保存済みの client_review_id の送り直しは 403 にせず、そのカードの今の状態を返す（冪等）", async () => {
      const { deps, eventTracker, repo, vocabularyRepository } = setupLimit({ cardCount: CARD_LIMIT, reviewedTodayCount: REVIEW_LIMIT })
      vocabularyRepository.findReviewedCard.mockResolvedValue(buildCard({ dueDate: "2026-10-18", stage: 2 }))

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-18", lemma: "opt out of", stage: 2 } })
      expect(eventTracker.inputs).toEqual([])
    })

    it("Pro は上限を超えていても保存する", async () => {
      const { deps, eventTracker, repo, vocabularyRepository } = setupLimit({ cardCount: CARD_LIMIT * 2, reviewedTodayCount: REVIEW_LIMIT * 2 })
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
      expect(vocabularyRepository.saveReview).toHaveBeenCalledTimes(1)
      expect(eventTracker.inputs).toEqual([])
    })
  })

  describe("異常系", () => {
    it("カードが上限ちょうどなら、新しい単語の答えを保存せず 403（vocabulary_card_limit）にし、コミットの後に plan_limit_reached を送る（境界値）", async () => {
      const { deps, eventTracker, repo, vocabularyRepository } = setupLimit({ cardCount: CARD_LIMIT, reviewedTodayCount: 0 })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result).toEqual({
        error: {
          details: [{ code: "vocabulary_card_limit", message: expect.any(String), meta: { limit: CARD_LIMIT }, path: [] }],
          message: expect.any(String),
          statusCode: 403,
          type: "FORBIDDEN",
        },
        ok: false,
      })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
      expect(repo.streakRescueRepository.findByUserId).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([
        { name: "plan_limit_reached", properties: { limit: "vocabulary_card_limit", max: CARD_LIMIT, used: CARD_LIMIT }, source: "api", userId: USER.id },
      ])
    })

    it("今日の復習が上限ちょうどなら、作ってあるカードの答えを保存せず 403（vocabulary_daily_review_limit）にし、数え直す時刻（東京の次の日の 0 時）を返す（境界値）", async () => {
      const { deps, eventTracker, repo, vocabularyRepository } = setupLimit({ cardCount: 50, reviewedTodayCount: REVIEW_LIMIT })
      vocabularyRepository.findCardByLemma.mockResolvedValue(DUE_CARD)

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, deps)

      expect(result).toMatchObject({
        error: {
          details: [{ code: "vocabulary_daily_review_limit", meta: { limit: REVIEW_LIMIT, resets_at: "2026-10-15T15:00:00.000Z" }, path: [] }],
          statusCode: 403,
        },
        ok: false,
      })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
      expect(eventTracker.inputs).toEqual([
        { name: "plan_limit_reached", properties: { limit: "vocabulary_daily_review_limit", max: REVIEW_LIMIT, used: REVIEW_LIMIT }, source: "api", userId: USER.id },
      ])
    })

    it("全員 Pro の期間が終わった時刻ちょうどなら Free として上限で 403 にする（境界値）", async () => {
      const { deps, repo } = setupLimit({ cardCount: CARD_LIMIT, reviewedTodayCount: 0 })

      const result = await reviewVocabularyCard({ ...INPUT, userId: USER.id }, repo, { ...deps, promoProUntil: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 403 }, ok: false })
    })
  })
})

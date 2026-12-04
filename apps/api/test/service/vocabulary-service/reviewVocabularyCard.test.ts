import type { VocabularyCard } from "@repo/domain"

import type { TransactionContext, TransactionRunner } from "../../../src/repository"
import { reviewVocabularyCard } from "../../../src/service/vocabulary-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

import { createMockUserRepository, createMockVocabularyRepository, FIXED_NOW, USER } from "./fixtures"

const TX = {} as TransactionContext

const createTransactionRunner = () => ({
  run: vi.fn(async <T>(fn: (tx: TransactionContext) => Promise<T>) => fn(TX)) as TransactionRunner["run"],
})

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

const setup = () => {
  const learningPathRepository = createMockLearningPathRepository()
  const userRepository = createMockUserRepository()
  const vocabularyRepository = createMockVocabularyRepository()
  vocabularyRepository.saveReview.mockImplementation(async (input) =>
    buildCard({ dueDate: input.dueDate, lemma: input.lemma, stage: input.stageAfter }))
  const transactionRunner = createTransactionRunner()
  return {
    learningPathRepository,
    repo: { learningPathRepository, transactionRunner, userRepository, vocabularyRepository },
    transactionRunner,
    userRepository,
    vocabularyRepository,
  }
}

describe("reviewVocabularyCard", () => {
  describe("正常系", () => {
    it("カードの無い見出し語で覚えたなら、段階 1・3 日後・今日の study_date で保存する（Asia/Tokyo の今日は 2026-10-15）", async () => {
      const { repo, vocabularyRepository } = setup()

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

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

    it("保存した答えのトランザクションの中で学習パスを読み、現在地の単語のマスの条件を今日（Asia/Tokyo の 2026-10-15）で数える", async () => {
      const { learningPathRepository, repo, vocabularyRepository } = setup()
      const readingCompletedAt = new Date("2026-10-14T14:00:00.000Z")
      learningPathRepository.findCompletions.mockResolvedValue([buildPathCompletion({ completedAt: readingCompletedAt })])
      learningPathRepository.findVocabularyReviewId.mockResolvedValue(501)
      learningPathRepository.countVocabularyReviewsSince.mockResolvedValue(10)
      vocabularyRepository.summarize.mockResolvedValue({ dueCount: 2, learningCount: 2, masteredCount: 0, newCount: 3, nextDueDate: null })

      await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(learningPathRepository.findCompletions).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(learningPathRepository.findVocabularyReviewId).toHaveBeenCalledWith(USER.id, INPUT.clientReviewId, TX)
      expect(learningPathRepository.countVocabularyReviewsSince).toHaveBeenCalledWith(
        USER.id,
        { since: readingCompletedAt, studyDate: "2026-10-15" },
        TX,
      )
      expect(vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, "2026-10-15", TX)
      expect(learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, readingAttemptId: null, tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", userId: USER.id, vocabularyReviewId: 501 }],
        TX,
      )
    })

    it.each([
      [2, "forgot" as const, 0, "2026-10-16"],
      [3, "remembered" as const, 4, null],
    ])("今日の分の段階 %d のカードで %s なら段階 %d・次は %s", async (stageBefore, grade, stageAfter, dueDate) => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-15", stage: stageBefore }))

      await reviewVocabularyCard(USER.id, { ...INPUT, grade }, repo, { now: FIXED_NOW })

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ dueDate, stageAfter, stageBefore }), TX)
    })

    it("次に出す日を過ぎたカードも今日の分として保存する", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-01", stage: 1 }))

      await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ dueDate: "2026-10-22", stageAfter: 2, stageBefore: 1 }), TX)
    })

    it("次に出す日が明日のカード（今日の分ではない）には保存せず、学習パスにも触れず、今の状態を返す（境界値。戻るボタンで古い 1 回分を答え直したとき）", async () => {
      const { learningPathRepository, repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: "2026-10-16", stage: 0 }))

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-16", lemma: "opt out of", stage: 0 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
      expect(learningPathRepository.findCompletions).not.toHaveBeenCalled()
    })

    it("覚えた単語（段階 4・次に出す日なし）には保存せず、今の状態を返す", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.findCardByLemma.mockResolvedValue(buildCard({ dueDate: null, stage: 4 }))

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toEqual({ ok: true, value: { dueDate: null, lemma: "opt out of", stage: 4 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("見出し語は小文字にして扱う", async () => {
      const { repo, vocabularyRepository } = setup()

      await reviewVocabularyCard(USER.id, { ...INPUT, lemma: "Effect" }, repo, { now: FIXED_NOW })

      expect(vocabularyRepository.findCardByLemma).toHaveBeenCalledWith(USER.id, "effect", TX)
    })

    it.each([
      [60, 60],
      [61, 60],
    ])("見ていた秒数 %d は %d で保存する（境界値）", async (activeSeconds, saved) => {
      const { repo, vocabularyRepository } = setup()

      await reviewVocabularyCard(USER.id, { ...INPUT, activeSeconds }, repo, { now: FIXED_NOW })

      expect(vocabularyRepository.saveReview).toHaveBeenCalledWith(expect.objectContaining({ activeSeconds: saved }), TX)
    })

    it("保存済みの client_review_id なら保存せず、学習パスにも触れず、そのカードの今の状態を返す", async () => {
      const { learningPathRepository, repo, vocabularyRepository } = setup()
      vocabularyRepository.findReviewedCard.mockResolvedValue(buildCard({ dueDate: "2026-10-20", stage: 2 }))

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toEqual({ ok: true, value: { dueDate: "2026-10-20", lemma: "opt out of", stage: 2 } })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
      expect(learningPathRepository.findCompletions).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、トランザクションを始めない", async () => {
      const { repo, transactionRunner, userRepository } = setup()
      userRepository.findById.mockResolvedValue(null)

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 401 }, ok: false })
      expect(transactionRunner.run).not.toHaveBeenCalled()
    })

    it("ロックでユーザーが見つからなければ 401 で、保存しない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.lockUserForReview.mockResolvedValue(false)

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 401 }, ok: false })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
    })

    it("カードが無く候補にも無ければ 404 で、保存しない", async () => {
      const { learningPathRepository, repo, vocabularyRepository } = setup()
      vocabularyRepository.hasEncounter.mockResolvedValue(false)

      const result = await reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(vocabularyRepository.saveReview).not.toHaveBeenCalled()
      expect(learningPathRepository.findCompletions).not.toHaveBeenCalled()
    })

    it("学習パスの記録に失敗したら throw する（答えのトランザクションごと巻き戻す）", async () => {
      const { learningPathRepository, repo } = setup()
      learningPathRepository.findCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(reviewVocabularyCard(USER.id, INPUT, repo, { now: FIXED_NOW })).rejects.toThrow()
    })
  })
})

import type { TransactionContext } from "../../../src/repository"
import { recordLearningActivity } from "../../../src/service/learning-activity-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { createMockVocabularyRepository } from "../vocabulary-service/fixtures"

import { FIXED_NOW, TODAY, USER } from "./fixtures"

/**
 * 目印のトークン（読み書きが提出・答えと同じ tx に乗っているかを確かめるため）
 */
const TX = { fake: "tx" } as unknown as TransactionContext

const DEPS = { now: FIXED_NOW, today: TODAY, tx: TX, userId: USER.id }

const READING_SUBMISSION = { attemptId: 11, kind: "reading_submission" } as const

const VOCABULARY_REVIEW = { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" } as const

const READING_1_COMPLETED_AT = new Date("2026-12-04T01:00:00.000Z")

/**
 * 既定は今日の分が 10 枚残っている
 */
const setup = () => {
  const learningPathRepository = createMockLearningPathRepository()
  const vocabularyRepository = createMockVocabularyRepository()
  vocabularyRepository.summarize.mockResolvedValue({ dueCount: 4, learningCount: 4, masteredCount: 0, newCount: 6, nextDueDate: null })
  return { learningPathRepository, vocabularyRepository }
}

const setRemainingCount = (repo: ReturnType<typeof setup>, remainingCount: number) => {
  repo.vocabularyRepository.summarize.mockResolvedValue({
    dueCount: 0,
    learningCount: 0,
    masteredCount: 0,
    newCount: remainingCount,
    nextDueDate: null,
  })
}

/**
 * 準備運動の 1 マス目が埋まり、現在地が単語のマス（warmup.vocabulary-1）
 */
const setCurrentToVocabularyTile = (repo: ReturnType<typeof setup>) => {
  repo.learningPathRepository.findCompletions.mockResolvedValue([buildPathCompletion({ completedAt: READING_1_COMPLETED_AT })])
}

const EMPTY_ACTIVITY_COLUMNS = { readingAttemptId: null, vocabularyReviewId: null }

/**
 * 準備運動のマスを、渡したキーの分だけ活動なしで埋めた記録
 */
const buildWarmupCompletions = (tileKeys: string[]) =>
  tileKeys.map((tileKey, index) =>
    buildPathCompletion({
      ...EMPTY_ACTIVITY_COLUMNS,
      id: index + 1,
      passageId: null,
      tileKey,
      tileKind: tileKey.includes("vocabulary") ? "vocabulary" : "reading",
    }))

describe("recordLearningActivity", () => {
  describe("正常系", () => {
    it("現在地が読解のマスなら、提出で挑戦の ID 付きで埋め、学習パスを同じ tx で読み書きする", async () => {
      const repo = setup()

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      const inserted = { completedAt: FIXED_NOW, readingAttemptId: 11, tileKey: "warmup.reading-1", tileKind: "reading", vocabularyReviewId: null }
      expect(result).toEqual({ completedTiles: [{ id: 1000, celebratedAt: null, ...inserted }] })
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith([{ ...inserted, userId: USER.id }], TX)
      /**
       * 次の現在地（単語のマス）で今日の分が残っているかを、提出と同じ tx で数える
       */
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, TODAY, TX)
    })

    it("現在地が単語のマスなら、10 枚目の答えで答えの ID 付きで埋め、直前のマスの完了の時刻より後の答えを数える", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      repo.learningPathRepository.findVocabularyReviewId.mockResolvedValue(501)
      repo.learningPathRepository.countVocabularyReviewsSince.mockResolvedValue(10)

      const result = await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      const inserted = { completedAt: FIXED_NOW, readingAttemptId: null, tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", vocabularyReviewId: 501 }
      expect(result.completedTiles).toEqual([expect.objectContaining(inserted)])
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith([{ ...inserted, userId: USER.id }], TX)
      expect(repo.learningPathRepository.findVocabularyReviewId).toHaveBeenCalledWith(USER.id, VOCABULARY_REVIEW.clientReviewId, TX)
      expect(repo.learningPathRepository.countVocabularyReviewsSince).toHaveBeenCalledWith(
        USER.id,
        { since: READING_1_COMPLETED_AT, studyDate: TODAY },
        TX,
      )
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, TODAY, TX)
    })

    it("10 枚に届かなくても、今日の分が 0 枚になった答えで単語のマスを埋める", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      setRemainingCount(repo, 0)
      repo.learningPathRepository.findVocabularyReviewId.mockResolvedValue(501)
      repo.learningPathRepository.countVocabularyReviewsSince.mockResolvedValue(3)

      const result = await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      expect(result.completedTiles).toEqual([expect.objectContaining({ tileKey: "warmup.vocabulary-1", vocabularyReviewId: 501 })])
      /**
       * 次の現在地は読解のマスなので、自動で埋めるかを見るために数え直さない
       */
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledTimes(1)
    })

    it("読解のマスを埋めた後、次の単語のマスで今日の分が 0 枚なら、単語のマスも同じ時刻で活動なしで埋める", async () => {
      const repo = setup()
      setRemainingCount(repo, 0)

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result.completedTiles.map((tile) => tile.tileKey)).toEqual(["warmup.reading-1", "warmup.vocabulary-1"])
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenNthCalledWith(
        2,
        [{ ...EMPTY_ACTIVITY_COLUMNS, completedAt: FIXED_NOW, tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", userId: USER.id }],
        TX,
      )
    })

    it("最後のマスを埋めたら、次の現在地が無いので今日の分を数えない", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue(
        buildWarmupCompletions(["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2"]),
      )

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result.completedTiles).toEqual([expect.objectContaining({ readingAttemptId: 11, tileKey: "warmup.reading-3" })])
      expect(repo.vocabularyRepository.summarize).not.toHaveBeenCalled()
    })

    it("現在地の単語のマスで今日の分が 0 枚なら（問題が非公開にされて単語が消えたなど）、読解の提出で単語のマスを活動なしで埋め、続く読解のマスを提出で埋め、その次の 0 枚の単語のマスも埋める", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      setRemainingCount(repo, 0)

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result.completedTiles).toEqual([
        expect.objectContaining({ ...EMPTY_ACTIVITY_COLUMNS, completedAt: FIXED_NOW, tileKey: "warmup.vocabulary-1" }),
        expect.objectContaining({ completedAt: FIXED_NOW, readingAttemptId: 11, tileKey: "warmup.reading-2", vocabularyReviewId: null }),
        expect.objectContaining({ ...EMPTY_ACTIVITY_COLUMNS, completedAt: FIXED_NOW, tileKey: "warmup.vocabulary-2" }),
      ])
      expect(repo.learningPathRepository.insertCompletions.mock.calls.map(([inputs]) => inputs.map((input) => input.tileKey))).toEqual([
        ["warmup.vocabulary-1"],
        ["warmup.reading-2"],
        ["warmup.vocabulary-2"],
      ])
      /**
       * 1 回の活動の中では今日の分が変わらないので、数えるのは 1 回だけ
       */
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledTimes(1)
    })

    it("答えが単語のマスを埋めなかったとき、続けて今日の分が 0 枚かを見るのに数え直さない", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      setRemainingCount(repo, 1)
      repo.learningPathRepository.findVocabularyReviewId.mockResolvedValue(501)
      repo.learningPathRepository.countVocabularyReviewsSince.mockResolvedValue(9)

      await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("現在地が今日の分の残っている単語のマスなら、読解の提出では何も埋めない（今日の分は同じ tx で数える）", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      setRemainingCount(repo, 1)

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(repo.vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, TODAY, TX)
    })

    it("9 枚目の答えで今日の分が残っていれば埋めない（境界値）", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)
      setRemainingCount(repo, 1)
      repo.learningPathRepository.findVocabularyReviewId.mockResolvedValue(501)
      repo.learningPathRepository.countVocabularyReviewsSince.mockResolvedValue(9)

      const result = await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("保存されていない答え（client_review_id の行が無い）は答えの数に入れず、今日の分が残っていれば何も埋めない", async () => {
      const repo = setup()
      setCurrentToVocabularyTile(repo)

      const result = await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.countVocabularyReviewsSince).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it("現在地が読解のマスなら、単語の答えでは答えを引かず、今日の分も数えない", async () => {
      const repo = setup()

      const result = await recordLearningActivity(VOCABULARY_REVIEW, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.findVocabularyReviewId).not.toHaveBeenCalled()
      expect(repo.vocabularyRepository.summarize).not.toHaveBeenCalled()
    })

    it("全部のマスが埋まっていれば、埋まったマスを読むだけで何もしない", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue(
        buildWarmupCompletions(["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"]),
      )

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(repo.vocabularyRepository.summarize).not.toHaveBeenCalled()
    })

    it("一意の索引にぶつかって入らなかった（同じマスを同時に埋めた）なら、続けて自動で埋めることもしない", async () => {
      const repo = setup()
      setRemainingCount(repo, 0)
      repo.learningPathRepository.insertCompletions.mockResolvedValue([])

      const result = await recordLearningActivity(READING_SUBMISSION, repo, DEPS)

      expect(result).toEqual({ completedTiles: [] })
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(repo.vocabularyRepository.summarize).not.toHaveBeenCalled()
    })

    it("書き込みに失敗したら throw する（呼び出し側のトランザクションごと巻き戻すため）", async () => {
      const repo = setup()
      repo.learningPathRepository.insertCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(recordLearningActivity(READING_SUBMISSION, repo, DEPS)).rejects.toThrow()
    })
  })
})

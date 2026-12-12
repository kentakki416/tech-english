import { VOCABULARY_DAILY_NEW_WORD_LIMIT } from "@repo/domain"

import { getVocabularySummary } from "../../../src/service/vocabulary-service"

import { createMockUserRepository, createMockVocabularyRepository, FIXED_NOW, USER } from "./fixtures"

describe("getVocabularySummary", () => {
  describe("正常系", () => {
    it("users.timezone の今日で数を集め、今日出す新しい単語の数を足して返す", async () => {
      const userRepository = createMockUserRepository()
      const vocabularyRepository = createMockVocabularyRepository()
      const counts = { dueCount: 4, learningCount: 23, masteredCount: 41, newCount: 6, newStartedTodayCount: 2, nextDueDate: "2026-10-16" }
      vocabularyRepository.summarize.mockResolvedValue(counts)

      const result = await getVocabularySummary(USER.id, { userRepository, vocabularyRepository }, { now: FIXED_NOW })

      expect(result).toEqual({ ok: true, value: { ...counts, todayNewCount: 6 } })
      expect(vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, "2026-10-15")
    })

    it.each([
      ["上限まであと 3 語", VOCABULARY_DAILY_NEW_WORD_LIMIT - 3, 3],
      ["上限に達した", VOCABULARY_DAILY_NEW_WORD_LIMIT, 0],
    ])("まだ出ていない単語が上限より多く、%s なら、今日出す新しい単語は上限の残り（%d 語始めて %d 語）。まだ出ていない単語の数は切らない", async (_label, newStartedTodayCount, todayNewCount) => {
      const userRepository = createMockUserRepository()
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.summarize.mockResolvedValue({ dueCount: 0, learningCount: 0, masteredCount: 0, newCount: 300, newStartedTodayCount, nextDueDate: null })

      const result = await getVocabularySummary(USER.id, { userRepository, vocabularyRepository }, { now: FIXED_NOW })

      expect(result).toMatchObject({ ok: true, value: { newCount: 300, todayNewCount } })
    })

    it("読み取りだけなので、タイムゾーンは primary を指定せずに読む（read replica から読む）", async () => {
      const userRepository = createMockUserRepository()

      await getVocabularySummary(USER.id, { userRepository, vocabularyRepository: createMockVocabularyRepository() }, { now: FIXED_NOW })

      expect(userRepository.findById.mock.calls).toEqual([[USER.id]])
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、単語帳のリポジトリを呼ばない", async () => {
      const userRepository = createMockUserRepository()
      userRepository.findById.mockResolvedValue(null)
      const vocabularyRepository = createMockVocabularyRepository()

      const result = await getVocabularySummary(USER.id, { userRepository, vocabularyRepository }, { now: FIXED_NOW })

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(vocabularyRepository.summarize).not.toHaveBeenCalled()
    })

    it("リポジトリが throw したらそのまま reject する", async () => {
      const userRepository = createMockUserRepository()
      const vocabularyRepository = createMockVocabularyRepository()
      vocabularyRepository.summarize.mockRejectedValue(new Error("Database connection failed"))

      await expect(getVocabularySummary(USER.id, { userRepository, vocabularyRepository }, { now: FIXED_NOW })).rejects.toThrow()
    })
  })
})

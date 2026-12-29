import { getGrammarTestProgress } from "../../../src/service/grammar-test-service"

import { ALPHA_TEST, buildTestSubmission, createGrammarTestRepo, USER } from "./fixtures"

describe("getGrammarTestProgress", () => {
  describe("正常系", () => {
    it("採点が無ければ、最高点 null・今の問題の数・不合格・最後の採点 null・0 回", async () => {
      const repo = createGrammarTestRepo()

      const result = await getGrammarTestProgress({ chapterKey: "alpha", userId: USER.id }, repo)

      expect(repo.grammarProgressRepository.findTestSubmissions).toHaveBeenCalledWith(USER.id, "alpha.test", { fromPrimary: true })
      expect(result).toEqual({
        ok: true,
        value: { bestCorrectCount: null, chapterKey: "alpha", exerciseCount: 3, isPassed: false, lastSubmission: null, submissionCount: 0 },
      })
    })

    it("採点が 3 回あれば、最高点とその合格・最後の採点の問題の数と合格・答えと結果・回数を返す", async () => {
      const repo = createGrammarTestRepo()
      const last = buildTestSubmission(3, 1, { exerciseCount: 4 })
      repo.grammarProgressRepository.findTestSubmissions.mockResolvedValue([buildTestSubmission(1, 2), buildTestSubmission(2, 3), last])

      const result = await getGrammarTestProgress({ chapterKey: "alpha", userId: USER.id }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          bestCorrectCount: 3,
          chapterKey: "alpha",
          exerciseCount: 3,
          isPassed: true,
          lastSubmission: {
            correctCount: 1,
            exerciseCount: 4,
            isPassed: false,
            items: ALPHA_TEST.exercises.map((exercise, index) => ({ answer: { choiceIndex: index < 1 ? 0 : 1, type: "choice" }, exercise, isCorrect: index < 1 })),
            submittedAt: last.createdAt,
          },
          submissionCount: 3,
        },
      })
    })
  })

  describe("異常系", () => {
    it("章末テストが無ければ（下書き・存在しない）NOT_FOUND（404）", async () => {
      const repo = createGrammarTestRepo()

      const result = await getGrammarTestProgress({ chapterKey: "beta", userId: USER.id }, repo)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
    })
  })
})

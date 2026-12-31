import type { GrammarAnswer } from "@repo/domain"

import { getGrammarSectionProgress } from "../../../src/service/grammar-progress-service"

import { ALPHA_ONE, buildProgress, createGrammarProgressRepo, FIXED_NOW, USER } from "./fixtures"

/**
 * 節の答えの活動を、ID・設問のキー・正誤・答えを指定して作る
 */
const buildAnswerActivity = (id: number, exerciseKey: string, isCorrect: boolean, answer: GrammarAnswer) => ({ id, answer, exerciseKey, isCorrect, createdAt: FIXED_NOW })

describe("getGrammarSectionProgress", () => {
  describe("正常系", () => {
    it("答えた設問だけを今の中身の順に、回数・1 回目の正誤・最後の答えと記録した正誤で返し、消えた設問の答えは返さない", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findSectionAnswers.mockResolvedValue([
        buildAnswerActivity(1, "alpha-fill", true, { text: "is called", type: "fill_blank" }),
        buildAnswerActivity(2, "alpha-choice", false, { choiceIndex: 1, type: "choice" }),
        buildAnswerActivity(3, "removed-exercise", true, { choiceIndex: 0, type: "choice" }),
        buildAnswerActivity(4, "alpha-choice", true, { choiceIndex: 0, type: "choice" }),
      ])
      repo.grammarProgressRepository.findProgress.mockResolvedValue(buildProgress())

      const result = await getGrammarSectionProgress({ sectionKey: "alpha.one", userId: USER.id }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          completedAt: null,
          completion: { canComplete: false, firstCorrectCount: 1, retryExerciseKeys: [], unansweredExerciseKeys: ["alpha-reorder"] },
          exercises: [
            { answerCount: 2, exercise: ALPHA_ONE.exercises[0], firstIsCorrect: false, lastAnswer: { choiceIndex: 0, type: "choice" }, lastIsCorrect: true },
            { answerCount: 1, exercise: ALPHA_ONE.exercises[2], firstIsCorrect: true, lastAnswer: { text: "is called", type: "fill_blank" }, lastIsCorrect: true },
          ],
          sectionKey: "alpha.one",
        },
      })
      expect(repo.grammarProgressRepository.findSectionAnswers).toHaveBeenCalledWith(USER.id, "alpha.one", { fromPrimary: true })
    })

    it("何も答えていなければ設問は空で、全部が未回答", async () => {
      const repo = createGrammarProgressRepo()

      const result = await getGrammarSectionProgress({ sectionKey: "alpha.one", userId: USER.id }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          completedAt: null,
          completion: { canComplete: false, firstCorrectCount: 0, retryExerciseKeys: [], unansweredExerciseKeys: ["alpha-choice", "alpha-reorder", "alpha-fill"] },
          exercises: [],
          sectionKey: "alpha.one",
        },
      })
    })

    it("完了した節は完了の時刻を返す", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findProgress.mockResolvedValue(buildProgress({ completedActivityId: 5, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount: 3 }))

      const result = await getGrammarSectionProgress({ sectionKey: "alpha.one", userId: USER.id }, repo)

      expect(result.ok && result.value.completedAt).toEqual(FIXED_NOW)
    })
  })

  describe("異常系", () => {
    it("節が無ければ NOT_FOUND（404）で、記録を読まない", async () => {
      const repo = createGrammarProgressRepo()

      const result = await getGrammarSectionProgress({ sectionKey: "beta.one", userId: USER.id }, repo)

      expect(result).toMatchObject({ error: { statusCode: 404, type: "NOT_FOUND" }, ok: false })
      expect(repo.grammarProgressRepository.findSectionAnswers).not.toHaveBeenCalled()
    })
  })
})

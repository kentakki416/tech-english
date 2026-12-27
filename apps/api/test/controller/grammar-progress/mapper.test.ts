import { convertGrammarTestDetailToResponse, convertGrammarTestResultItemToResponse } from "../../../src/controller/grammar-progress/mapper"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"

const alphaFill = buildGrammarCatalogFixture().parts[0].chapters[0].sections[0].exercises.find((exercise) => exercise.key === "alpha-fill")!

describe("convertGrammarTestResultItemToResponse", () => {
  describe("正常系", () => {
    it("章末テストで別解に正解した答えは、その別解を正しい答えにし、最初の候補をほかの答え方にする", () => {
      expect(convertGrammarTestResultItemToResponse({ answer: { text: "GETS CALLED", type: "fill_blank" }, exercise: alphaFill, isCorrect: true })).toEqual({
        answer: { text: "GETS CALLED", type: "fill_blank" },
        exercise_key: "alpha-fill",
        result: {
          correct_answer: { text: "gets called", type: "fill_blank" },
          explanation_ja: "穴埋めの解説",
          is_correct: true,
          mistake_ja: "穴埋めのよくある間違い",
          other_answers: [{ text: "is called", type: "fill_blank" }],
        },
      })
    })

    it("章末テストで間違えた答えは、最初の候補を正しい答えにし、残りの候補をほかの答え方にする", () => {
      expect(convertGrammarTestResultItemToResponse({ answer: { text: "called", type: "fill_blank" }, exercise: alphaFill, isCorrect: false }).result).toMatchObject({
        correct_answer: { text: "is called", type: "fill_blank" },
        other_answers: [{ text: "gets called", type: "fill_blank" }],
      })
    })
  })
})

describe("convertGrammarTestDetailToResponse", () => {
  describe("正常系", () => {
    it("章末テストの成績の最後の提出でも、別解に正解した答えの正しい答えをその別解にする", () => {
      const response = convertGrammarTestDetailToResponse({
        bestCorrectCount: 1,
        chapterKey: "alpha",
        exerciseCount: 1,
        isPassed: true,
        lastSubmission: {
          correctCount: 1,
          exerciseCount: 1,
          isPassed: true,
          items: [{ answer: { text: "gets called", type: "fill_blank" }, exercise: alphaFill, isCorrect: true }],
          submittedAt: new Date("2026-12-27T00:00:00.000Z"),
        },
        submissionCount: 1,
      })

      expect(response.last_submission?.results[0]?.result).toMatchObject({
        correct_answer: { text: "gets called", type: "fill_blank" },
        other_answers: [{ text: "is called", type: "fill_blank" }],
      })
    })
  })
})

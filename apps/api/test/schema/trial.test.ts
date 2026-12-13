import { gradeTrialPassageResponseSchema } from "@repo/api-schema"

/**
 * 試す頁の採点のレスポンスのスキーマ（@repo/api-schema）のうち、値を補うものを確かめる
 */
const QUESTION = {
  id: 1,
  choices: ["a", "b", "c", "d"],
  choices_ja: null,
  correct_choice_index: 1,
  explanation_ja: "解説",
  is_correct: false,
  order_index: 0,
  prompt: "Why?",
  prompt_ja: null,
  selected_choice_index: 0,
  type: "detail",
}

const EVIDENCE = { block_index: 1, quote: "Effects are an escape hatch", segment_end: 24, segment_start: 15 }

describe("gradeTrialPassageResponseSchema", () => {
  describe("正常系", () => {
    it("設問の根拠の範囲（evidence）をそのまま読む", () => {
      const parsed = gradeTrialPassageResponseSchema.parse({ correct_count: 0, question_count: 1, questions: [{ ...QUESTION, evidence: EVIDENCE }] })

      expect(parsed.questions[0]?.evidence).toEqual(EVIDENCE)
    })
  })

  describe("異常系", () => {
    it("evidence を返さない古い api の結果（根拠の引用 evidence_quote だけ）は、evidence を null として読み、採点の結果を捨てない", () => {
      const parsed = gradeTrialPassageResponseSchema.parse({
        correct_count: 0,
        question_count: 1,
        questions: [{ ...QUESTION, evidence_quote: "Effects are an escape hatch" }],
      })

      expect(parsed.questions[0]).toEqual({ ...QUESTION, evidence: null })
    })
  })
})

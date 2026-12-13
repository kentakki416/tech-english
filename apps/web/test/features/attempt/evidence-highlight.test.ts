import { type EvidenceQuestion, resolveEvidenceHighlight } from "@/features/attempt/evidence-highlight"

/**
 * 設問 1 は正解、2 は根拠の無い不正解、3 と 4 は根拠のある不正解
 */
const QUESTIONS: EvidenceQuestion[] = [
  { id: 1, evidence: { block_index: 0, quote: "first", segment_end: 4, segment_start: 1 }, is_correct: true },
  { id: 2, evidence: null, is_correct: false },
  { id: 3, evidence: { block_index: 2, quote: "third", segment_end: 9, segment_start: 5 }, is_correct: false },
  { id: 4, evidence: { block_index: 3, quote: "fourth", segment_end: 3, segment_start: 0 }, is_correct: false },
]

describe("resolveEvidenceHighlight", () => {
  describe("正常系", () => {
    it("押して選んだ設問が無ければ、根拠のある最初の不正解の設問と、その根拠の範囲を返す", () => {
      expect(resolveEvidenceHighlight(QUESTIONS, null)).toEqual({ highlight: { blockIndex: 2, segmentEnd: 9, segmentStart: 5 }, questionId: 3 })
    })

    it("押して選んだ設問があれば、正解の設問でもその設問の根拠の範囲を返す", () => {
      expect(resolveEvidenceHighlight(QUESTIONS, 1)).toEqual({ highlight: { blockIndex: 0, segmentEnd: 4, segmentStart: 1 }, questionId: 1 })
    })
  })

  describe("異常系", () => {
    it("選んだ設問に根拠が無ければ、根拠のある最初の不正解の設問を返す", () => {
      expect(resolveEvidenceHighlight(QUESTIONS, 2)?.questionId).toBe(3)
    })

    it.each([
      ["設問が無い（採点の前）", []],
      ["全問正解", QUESTIONS.filter(question => question.is_correct)],
      ["不正解の設問に根拠が無い", QUESTIONS.slice(0, 2)],
    ])("%sなら null を返す", (_label, questions) => {
      expect(resolveEvidenceHighlight(questions, null)).toBeNull()
    })
  })
})

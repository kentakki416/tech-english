import { findNextUnansweredQuestion } from "@/components/features/attempt/next-unanswered-question"

const QUESTIONS = [{ id: 11 }, { id: 12 }, { id: 13 }, { id: 14 }]

describe("findNextUnansweredQuestion", () => {
  describe("正常系", () => {
    it("後ろにまだの設問があれば、その最初を forward で返す", () => {
      expect(findNextUnansweredQuestion(QUESTIONS, { 11: 0, 12: 1 }, 1)).toEqual({ direction: "forward", index: 2 })
    })

    it("後ろの答えた設問は飛ばす", () => {
      expect(findNextUnansweredQuestion(QUESTIONS, { 11: 0, 12: 1, 13: 2 }, 0)).toEqual({ direction: "forward", index: 3 })
    })

    it("後ろに無ければ、先頭からのまだの設問の最初を backward で返す", () => {
      expect(findNextUnansweredQuestion(QUESTIONS, { 12: 1, 14: 3 }, 3)).toEqual({ direction: "backward", index: 0 })
    })
  })

  describe("異常系", () => {
    it("ほかにまだの設問が無ければ null", () => {
      expect(findNextUnansweredQuestion(QUESTIONS, { 11: 0, 12: 1, 13: 2, 14: 3 }, 1)).toBeNull()
    })

    it("fromIndex の設問は答えていなくても返さない", () => {
      expect(findNextUnansweredQuestion(QUESTIONS, { 11: 0, 13: 2, 14: 3 }, 1)).toBeNull()
    })
  })
})

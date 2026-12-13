import { buildTrialGradeRequest, isEveryTrialQuestionAnswered } from "@/features/trial/trial-answers"

const QUESTIONS = [{ id: 201 }, { id: 202 }, { id: 203 }]

describe("isEveryTrialQuestionAnswered", () => {
  describe("正常系", () => {
    it.each([
      ["すべての設問に答えたら true", { 201: 1, 202: 0, 203: 3 }, true],
      ["1 問でも答えていなければ false（境界値）", { 201: 1, 202: 0 }, false],
      ["添字 0 も答えたとみなす", { 201: 0, 202: 0, 203: 0 }, true],
      ["何も答えていなければ false", {}, false],
    ])("%s", (_label, answers, expected) => {
      expect(isEveryTrialQuestionAnswered(QUESTIONS, answers)).toBe(expected)
    })
  })
})

describe("buildTrialGradeRequest", () => {
  describe("正常系", () => {
    it("設問の順に、選んだ選択肢の添字を入れ、選んでいない設問は null にする", () => {
      expect(buildTrialGradeRequest(QUESTIONS, { 201: 2, 203: 0 })).toEqual({
        answers: [
          { question_id: 201, selected_choice_index: 2 },
          { question_id: 202, selected_choice_index: null },
          { question_id: 203, selected_choice_index: 0 },
        ],
      })
    })
  })
})

import { buildTrialGradeRequest, countUnansweredTrialQuestions } from "@/features/trial/trial-answers"

const QUESTIONS = [{ id: 201 }, { id: 202 }, { id: 203 }]

describe("countUnansweredTrialQuestions", () => {
  describe("正常系", () => {
    it.each([
      ["すべての設問に答えたら 0", { 201: 1, 202: 0, 203: 3 }, 0],
      ["1 問だけ答えていなければ 1（境界値）", { 201: 1, 202: 0 }, 1],
      ["添字 0 も答えたとみなす", { 201: 0, 202: 0, 203: 0 }, 0],
      ["何も答えていなければ設問の数", {}, 3],
      ["問題に無い設問の答えは数えない", { 201: 1, 999: 2 }, 2],
    ])("%s", (_label, answers, expected) => {
      expect(countUnansweredTrialQuestions(QUESTIONS, answers)).toBe(expected)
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

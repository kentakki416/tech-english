import { render, screen } from "@testing-library/react"

import type { GrammarAnswerResponse, GrammarPublicExercise } from "@repo/api-schema"

import { AnsweredExerciseList } from "@/components/features/grammar/AnsweredExerciseList"
import type { ExerciseRecord } from "@/features/grammar/exercise-flow"

const FILL_BLANK: GrammarPublicExercise = {
  context_ja: null,
  hint_ja: null,
  key: "cannot-recover",
  prompt_ja: "空所を埋めてください",
  source: "docs",
  sentence: "Deleted branches ____ be recovered after 30 days.",
  type: "fill_blank",
}

/**
 * cannot-recover に can't と答えて正解した記録を、ほかの答え方を otherAnswers にして作る
 */
const buildRecord = (otherAnswers: GrammarAnswerResponse[]): ExerciseRecord => ({
  answer_count: 1,
  exercise_key: "cannot-recover",
  first_is_correct: true,
  last_answer: { text: "can't", type: "fill_blank" },
  last_result: { correct_answer: { text: "can't", type: "fill_blank" }, explanation_ja: "解説", is_correct: true, mistake_ja: "間違い", other_answers: otherAnswers },
})

describe("AnsweredExerciseList", () => {
  describe("正常系", () => {
    it("ほかの答え方があれば、正しい答えの下に「 ／ 」で区切って出す", () => {
      render(
        <AnsweredExerciseList
          choiceOrders={new Map()}
          exercises={[FILL_BLANK]}
          records={[buildRecord([{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }])]}
        />,
      )

      expect(screen.getByText("ほかの答え方：").parentElement?.textContent).toBe("ほかの答え方：cannot ／ can not")
    })

    it("ほかの答え方が無ければ、その行を出さない", () => {
      render(<AnsweredExerciseList choiceOrders={new Map()} exercises={[FILL_BLANK]} records={[buildRecord([])]} />)

      expect(screen.getByText("正しい答え：")).toBeTruthy()
      expect(screen.queryByText("ほかの答え方：")).toBeNull()
    })
  })
})

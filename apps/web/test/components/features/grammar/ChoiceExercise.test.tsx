import { render, screen } from "@testing-library/react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { ChoiceExercise } from "@/components/features/grammar/ChoiceExercise"
import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"

type ChoiceData = Extract<GrammarPublicExercise, { type: "choice" }>

const BASE = { context_ja: null, hint_ja: null, prompt_ja: "空所に入る組み合わせを選んでください", source: "issue" as const, type: "choice" as const }

const ONE_BLANK: ChoiceData = {
  ...BASE,
  choices: ["throws", "is thrown", "is throwing", "has thrown"],
  key: "error-thrown",
  sentence: "If the file cannot be found, an error ____.",
}

const TWO_BLANKS: ChoiceData = {
  ...BASE,
  choices: ["the / A", "a / The", "a / A", "the / The"],
  key: "a-then-the",
  sentence: "I found ____ bug in the parser. ____ bug only happens with empty files.",
}

const ORDER = [0, 1, 2, 3]

/**
 * 正解が 2 番目の選択肢（choice_index 1）の 4 択に choiceIndex で答えたときの、答えの帯の内容を作る
 */
const buildFeedback = (choiceIndex: number): ExerciseFeedback => ({
  answer: { choice_index: choiceIndex, type: "choice" },
  exerciseKey: "a-then-the",
  phase: "first_pass",
  result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "解説", is_correct: choiceIndex === 1, mistake_ja: "間違い", other_answers: [] },
})

/**
 * 問題の英文の段落（lang="en" の p）を返す
 */
const getSentence = (container: HTMLElement): HTMLElement => {
  const sentence = container.querySelector<HTMLElement>("p[lang='en']")
  if (!sentence) throw new Error("問題の英文が無い")
  return sentence
}

describe("ChoiceExercise", () => {
  describe("正常系", () => {
    it("空所が 2 つなら、選んだ選択肢の語を空所の順に入れる", () => {
      const { container } = render(<ChoiceExercise exercise={TWO_BLANKS} feedback={null} order={ORDER} selectedIndex={1} />)
      expect(getSentence(container).textContent).toBe("I found a bug in the parser. The bug only happens with empty files.")
    })

    it("空所が 2 つで答えた後は、答えた選択肢の語を空所の順に入れる", () => {
      const { container } = render(<ChoiceExercise exercise={TWO_BLANKS} feedback={buildFeedback(0)} order={ORDER} selectedIndex={0} />)
      expect(getSentence(container).textContent).toBe("I found the bug in the parser. A bug only happens with empty files.")
    })

    it("選ぶ前は、どの空所も空所として読み上げる（____ の文字を出さない）", () => {
      const { container } = render(<ChoiceExercise exercise={TWO_BLANKS} feedback={null} order={ORDER} selectedIndex={null} />)
      expect(screen.getAllByText("空所")).toHaveLength(2)
      expect(getSentence(container).textContent).not.toContain("____")
    })

    it("空所が 1 つなら、選んだ選択肢をそのまま空所に入れる", () => {
      const { container } = render(<ChoiceExercise exercise={ONE_BLANK} feedback={null} order={ORDER} selectedIndex={1} />)
      expect(getSentence(container).textContent).toBe("If the file cannot be found, an error is thrown.")
    })
  })

  describe("異常系", () => {
    it("区切りの数が空所の数と違う選択肢を選んだら、どの空所にも入れない", () => {
      const mismatched: ChoiceData = { ...TWO_BLANKS, choices: ["a", "a / The", "a / A", "the / The"] }
      const { container } = render(<ChoiceExercise exercise={mismatched} feedback={null} order={ORDER} selectedIndex={0} />)
      expect(screen.getAllByText("空所")).toHaveLength(2)
      expect(getSentence(container).textContent).toBe("I found 空所 bug in the parser. 空所 bug only happens with empty files.")
    })
  })
})

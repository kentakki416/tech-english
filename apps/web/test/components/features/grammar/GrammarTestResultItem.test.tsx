import { render, screen } from "@testing-library/react"

import type { GrammarPublicExercise, GrammarTestResultItemResponse } from "@repo/api-schema"

import { GrammarTestResultItem } from "@/components/features/grammar/GrammarTestResultItem"

const CHOICE: GrammarPublicExercise = {
  choices: ["確認を求めずに上書きする", "上書きする前に確認する"],
  context_ja: "コマンドの `--force` の説明",
  hint_ja: null,
  key: "overwrite-without-asking",
  prompt_ja: "この文の意味として正しいものはどれですか。",
  sentence: "Overwrite the file without asking for confirmation.",
  source: "cli",
  type: "choice",
}

const WRONG_ITEM: GrammarTestResultItemResponse = {
  answer: { choice_index: 1, type: "choice" },
  exercise_key: "overwrite-without-asking",
  result: {
    correct_answer: { choice_index: 0, type: "choice" },
    explanation_ja: "without の後ろの -ing は「〜せずに」",
    is_correct: false,
    mistake_ja: "without を「前に」と読みやすい",
    other_answers: [],
  },
}

describe("GrammarTestResultItem", () => {
  describe("正常系", () => {
    it("場面のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const { container } = render(<ul><GrammarTestResultItem choiceOrder={[0, 1]} exercise={CHOICE} item={WRONG_ITEM} number={1} /></ul>)

      const code = screen.getByText("--force")
      expect(code.closest("code")).not.toBeNull()
      expect(code.closest(".whitespace-nowrap")).not.toBeNull()
      expect(container.textContent).toContain("コマンドの --force の説明")
      expect(container.textContent).not.toContain("`")
    })
  })
})

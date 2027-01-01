import { render, screen } from "@testing-library/react"
import { createRef } from "react"

import type { GrammarPublicExercise } from "@repo/api-schema"

import { ExercisePrompt } from "@/components/features/grammar/ExercisePrompt"

const REORDER: GrammarPublicExercise = {
  context_ja: "コマンドの `--force` の説明",
  hint_ja: null,
  key: "overwrite-without-asking",
  prompt_ja: "「確認を求めずに、ファイルを上書きする。」という意味になるように並べ替えてください。",
  source: "cli",
  tokens: ["asking", "Overwrite", "for", "without", "file", "the", "confirmation."],
  type: "reorder",
}

describe("ExercisePrompt", () => {
  describe("正常系", () => {
    it("場面のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const { container } = render(
        <ExercisePrompt exercise={REORDER} headingRef={createRef()} isAnswered={false} isHintOpen={false} isRetry={false} onHintToggle={() => undefined} />,
      )

      const code = screen.getByText("--force")
      expect(code.closest("code")).not.toBeNull()
      expect(code.closest(".whitespace-nowrap")).not.toBeNull()
      expect(container.textContent).toContain("コマンドの --force の説明")
      expect(container.textContent).not.toContain("`")
    })
  })
})

import { render, screen } from "@testing-library/react"

import { QuestionExplanation } from "@/components/features/attempt/QuestionExplanation"

describe("QuestionExplanation", () => {
  describe("正常系", () => {
    it("解説のバッククォートで囲んだ英語はコードの見た目にし、バッククォートを出さない", () => {
      const { container } = render(
        <QuestionExplanation evidence={null} explanation="`INSERT` が `DELETE` より先に実行されるわけではありません。" />,
      )

      expect(screen.getByText("INSERT").tagName).toBe("CODE")
      expect(screen.getByText("DELETE").tagName).toBe("CODE")
      expect(container.textContent).toBe("INSERT が DELETE より先に実行されるわけではありません。")
    })
  })
})

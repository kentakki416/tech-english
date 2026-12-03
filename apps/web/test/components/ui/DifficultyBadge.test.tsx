import { render } from "@testing-library/react"

import { DifficultyBadge } from "@/components/ui/DifficultyBadge"

describe("DifficultyBadge", () => {
  describe("正常系", () => {
    it("難易度をラベルの文字で出し、棒は飾りとして読み上げない（色だけに頼らない）", () => {
      const { container } = render(<DifficultyBadge label="Normal" level={2} />)

      const badge = container.firstElementChild
      expect(badge?.textContent).toBe("Normal")
      expect(badge?.querySelector("[aria-hidden]")?.childElementCount).toBe(3)
    })
  })
})

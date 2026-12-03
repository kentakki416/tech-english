import { render, screen } from "@testing-library/react"

import { ProgressBar } from "@/components/ui/ProgressBar"

describe("ProgressBar", () => {
  describe("正常系", () => {
    it("読み上げのラベルと今の % を持つ", () => {
      render(<ProgressBar label="今週の目標" value={0.5} />)

      const bar = screen.getByRole("progressbar", { name: "今週の目標" })
      expect(bar.getAttribute("aria-valuenow")).toBe("50")
      expect(bar.getAttribute("aria-valuemin")).toBe("0")
      expect(bar.getAttribute("aria-valuemax")).toBe("100")
    })
  })
})

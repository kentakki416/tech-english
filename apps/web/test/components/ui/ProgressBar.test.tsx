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

    it("着く先の印を置いても、読み上げるのは進みのバーの名前と % だけで、印は読み上げない", () => {
      render(<ProgressBar goal={{ icon: <svg aria-label="星" role="img" /> }} label="週の目標の進み" value={1} />)

      expect(screen.getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("100")
      expect(screen.queryByRole("img", { name: "星" })).toBeNull()
    })
  })
})

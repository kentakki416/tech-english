import { render, screen } from "@testing-library/react"

import { forTesting, ProgressBar } from "@/components/ui/ProgressBar"

const { convertProgressToPercent } = forTesting

describe("convertProgressToPercent", () => {
  describe("正常系", () => {
    it("0〜1 を整数の % にする", () => {
      expect(convertProgressToPercent(0.456)).toBe(46)
      expect(convertProgressToPercent(0)).toBe(0)
      expect(convertProgressToPercent(1)).toBe(100)
    })
  })

  describe("異常系", () => {
    it("範囲の外と数でない値は 0〜100 に収める", () => {
      expect(convertProgressToPercent(-0.2)).toBe(0)
      expect(convertProgressToPercent(1.5)).toBe(100)
      expect(convertProgressToPercent(Number.NaN)).toBe(0)
      expect(convertProgressToPercent(Number.POSITIVE_INFINITY)).toBe(0)
    })
  })
})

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

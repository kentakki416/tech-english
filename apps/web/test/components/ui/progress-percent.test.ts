import { convertProgressToPercent, isProgressComplete } from "@/components/ui/progress-percent"

describe("convertProgressToPercent", () => {
  describe("正常系", () => {
    it("0〜1 を整数の % にする", () => {
      expect(convertProgressToPercent(0.456)).toBe(46)
      expect(convertProgressToPercent(0)).toBe(0)
      expect(convertProgressToPercent(1)).toBe(100)
    })
  })

  describe("異常系", () => {
    it("範囲の外は 0 か 100 に、数でない値と無限大は 0 にする", () => {
      expect(convertProgressToPercent(-0.2)).toBe(0)
      expect(convertProgressToPercent(1.5)).toBe(100)
      expect(convertProgressToPercent(Number.NaN)).toBe(0)
      expect(convertProgressToPercent(Number.POSITIVE_INFINITY)).toBe(0)
    })
  })
})

describe("isProgressComplete", () => {
  describe("正常系", () => {
    it("1 以上なら届いた、1 未満なら届いていない", () => {
      expect(isProgressComplete(1)).toBe(true)
      expect(isProgressComplete(1.5)).toBe(true)
      expect(isProgressComplete(0.6)).toBe(false)
    })

    it("百分率に丸めると 100 になる値でも、1 未満なら届いていない", () => {
      expect(convertProgressToPercent(209 / 210)).toBe(100)
      expect(isProgressComplete(209 / 210)).toBe(false)
    })
  })

  describe("異常系", () => {
    it("数でない値と無限大は届いていない", () => {
      expect(isProgressComplete(Number.NaN)).toBe(false)
      expect(isProgressComplete(Number.POSITIVE_INFINITY)).toBe(false)
    })
  })
})

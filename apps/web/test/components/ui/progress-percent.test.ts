import { convertProgressToPercent } from "@/components/ui/progress-percent"

describe("convertProgressToPercent", () => {
  describe("正常系", () => {
    it("0〜1 を整数の % にする", () => {
      expect(convertProgressToPercent(0.456)).toBe(46)
      expect(convertProgressToPercent(0)).toBe(0)
      expect(convertProgressToPercent(1)).toBe(100)
    })

    it("1 に届くまでは、丸めると 100 になる値でも 99 で止める", () => {
      expect(convertProgressToPercent(209 / 210)).toBe(99)
      expect(convertProgressToPercent(0.999)).toBe(99)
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

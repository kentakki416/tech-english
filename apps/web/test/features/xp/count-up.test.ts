import { calculateCountUpValue } from "@/features/xp/count-up"

describe("calculateCountUpValue", () => {
  describe("正常系", () => {
    it("始まりは 0、終わりは目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 0, target: 25 })).toBe(0)
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 600, target: 25 })).toBe(25)
    })

    it("途中は減速しながら増える（半分の時間で 7/8）", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 80 })).toBe(70)
    })
  })

  describe("異常系", () => {
    it("時間を過ぎても目標の値を超えない", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 5000, target: 25 })).toBe(25)
    })

    it("長さが 0 なら最初から目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 0, elapsedMs: 0, target: 25 })).toBe(25)
    })

    it("目標が 0 ならずっと 0", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 0 })).toBe(0)
    })
  })
})

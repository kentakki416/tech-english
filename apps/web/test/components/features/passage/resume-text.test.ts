import { buildRemainingText } from "@/components/features/passage/resume-text"

describe("buildRemainingText", () => {
  describe("正常系", () => {
    it("残りがあれば「残り」と分:秒", () => {
      expect(buildRemainingText(252)).toBe("残り 4:12")
    })

    it("ちょうど 0 秒は残り 0:00（境界値）", () => {
      expect(buildRemainingText(0)).toBe("残り 0:00")
    })

    it("時間を過ぎたら「超過」と + を付ける", () => {
      expect(buildRemainingText(-65)).toBe("超過 +1:05")
    })
  })
})

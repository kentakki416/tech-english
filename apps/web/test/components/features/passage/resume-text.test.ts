import { buildRemainingText, describeRemaining } from "@/components/features/passage/resume-text"

describe("describeRemaining", () => {
  describe("正常系", () => {
    it("残りがあれば「残り」と分:秒", () => {
      expect(describeRemaining(252)).toEqual({ label: "残り", value: "4:12" })
      expect(buildRemainingText(252)).toBe("残り 4:12")
    })

    it("ちょうど 0 秒は残り 0:00（境界値）", () => {
      expect(describeRemaining(0)).toEqual({ label: "残り", value: "0:00" })
    })

    it("時間を過ぎたら「超過」と + を付ける", () => {
      expect(describeRemaining(-65)).toEqual({ label: "超過", value: "+1:05" })
      expect(buildRemainingText(-65)).toBe("超過 +1:05")
    })
  })
})

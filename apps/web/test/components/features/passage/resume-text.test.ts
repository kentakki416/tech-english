import {
  buildExpiryText,
  buildRemainingText,
  describeRemaining,
  summarizeExpiry,
} from "@/components/features/passage/resume-text"

const HOUR_MS = 60 * 60 * 1000

describe("describeRemaining", () => {
  describe("正常系", () => {
    it("残りがあれば「残り」と分:秒", () => {
      expect(describeRemaining(252)).toEqual({ label: "残り", value: "4:12" })
      expect(buildRemainingText(252)).toBe("残り 4:12")
    })
  })

  describe("境界値", () => {
    it("ちょうど 0 秒は残り 0:00", () => {
      expect(describeRemaining(0)).toEqual({ label: "残り", value: "0:00" })
    })

    it("時間を過ぎたら「超過」と + を付ける", () => {
      expect(describeRemaining(-65)).toEqual({ label: "超過", value: "+1:05" })
      expect(buildRemainingText(-65)).toBe("超過 +1:05")
    })
  })
})

describe("summarizeExpiry", () => {
  describe("正常系", () => {
    it("時間は切り上げる", () => {
      expect(summarizeExpiry(22 * HOUR_MS + 1)).toEqual({ hours: 23, isSoon: false })
      expect(buildExpiryText(22 * HOUR_MS + 1)).toBe("あと 23 時間で期限切れになります。")
    })
  })

  describe("境界値", () => {
    it("1 時間未満は「1 時間以内」で、期限が近い", () => {
      expect(summarizeExpiry(HOUR_MS - 1)).toEqual({ hours: null, isSoon: true })
      expect(buildExpiryText(HOUR_MS - 1)).toBe("あと 1 時間以内に期限切れになります。")
    })

    it("ちょうど 1 時間は 1 時間（期限が近い扱いにしない）", () => {
      expect(summarizeExpiry(HOUR_MS)).toEqual({ hours: 1, isSoon: false })
    })
  })
})

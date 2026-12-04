import { describeAttemptExpiry, summarizeExpiry } from "@/features/attempt/attempt-expiry"

const HOUR_MS = 60 * 60 * 1000

describe("summarizeExpiry", () => {
  describe("正常系", () => {
    it("時間は切り上げる", () => {
      expect(summarizeExpiry(22 * HOUR_MS + 1)).toEqual({ hours: 23, isSoon: false })
    })

    it("1 時間未満は時間を出さず、期限が近い（境界値）", () => {
      expect(summarizeExpiry(HOUR_MS - 1)).toEqual({ isSoon: true })
    })

    it("ちょうど 1 時間は 1 時間（期限が近い扱いにしない。境界値）", () => {
      expect(summarizeExpiry(HOUR_MS)).toEqual({ hours: 1, isSoon: false })
    })
  })
})

describe("describeAttemptExpiry", () => {
  describe("正常系", () => {
    it("1 時間以上は時間に切り上げる", () => {
      expect(describeAttemptExpiry(HOUR_MS)).toBe("あと 1 時間で期限切れになります。")
      expect(describeAttemptExpiry(HOUR_MS + 1)).toBe("あと 2 時間で期限切れになります。")
      expect(describeAttemptExpiry(24 * HOUR_MS)).toBe("あと 24 時間で期限切れになります。")
    })

    it("1 時間未満は「1 時間以内」にする", () => {
      expect(describeAttemptExpiry(HOUR_MS - 1)).toBe("あと 1 時間以内に期限切れになります。")
    })
  })

  describe("異常系", () => {
    it("期限を過ぎた（残りが 0 以下）ときも「1 時間以内」にする", () => {
      expect(describeAttemptExpiry(0)).toBe("あと 1 時間以内に期限切れになります。")
      expect(describeAttemptExpiry(-1)).toBe("あと 1 時間以内に期限切れになります。")
    })
  })
})

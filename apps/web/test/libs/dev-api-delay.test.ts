import { resolveDevApiDelayMs, waitForDevApiDelay } from "@/libs/dev-api-delay"

describe("resolveDevApiDelayMs", () => {
  describe("正常系", () => {
    it("development では設定の値を使う", () => {
      expect(resolveDevApiDelayMs("development", 2000)).toBe(2000)
    })
  })

  describe("異常系", () => {
    it("production と test では遅らせない", () => {
      expect(resolveDevApiDelayMs("production", 2000)).toBe(0)
      expect(resolveDevApiDelayMs("test", 2000)).toBe(0)
    })
  })
})

describe("waitForDevApiDelay", () => {
  describe("正常系", () => {
    it("指定のミリ秒だけ待つ", async () => {
      vi.useFakeTimers()
      let isDone = false
      const waiting = waitForDevApiDelay(2000).then(() => {
        isDone = true
      })

      await vi.advanceTimersByTimeAsync(1999)
      expect(isDone).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      await waiting
      expect(isDone).toBe(true)
      vi.useRealTimers()
    })
  })
})

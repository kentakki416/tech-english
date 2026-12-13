import { countConsecutiveLoadFailures, type LoadRetry } from "@/components/ui/load-retry-memory"

const RETRIED_AT = Date.UTC(2026, 11, 13, 10, 19, 50)

/**
 * ホームで、最初の読み込みに失敗した後に「もう一度読み込む」を押した記録を作る
 */
const buildLoadRetry = (overrides: Partial<LoadRetry> = {}): LoadRetry => ({
  failureCount: 1,
  path: "/",
  retriedAt: RETRIED_AT,
  ...overrides,
})

describe("countConsecutiveLoadFailures", () => {
  describe("正常系", () => {
    it("同じ URL で 30 秒以内に押していれば、押したときの回数に 1 を足す", () => {
      expect(countConsecutiveLoadFailures(buildLoadRetry(), "/", RETRIED_AT + 4000)).toBe(2)
      expect(countConsecutiveLoadFailures(buildLoadRetry({ failureCount: 2 }), "/", RETRIED_AT + 30_000)).toBe(3)
    })

    it("同じ記録と時刻なら何度呼んでも同じ数を返す（開発の StrictMode で effect が 2 回動いても回数が進まない）", () => {
      const loadRetry = buildLoadRetry({ failureCount: 2, path: "/attempts/1/result" })

      expect(countConsecutiveLoadFailures(loadRetry, "/attempts/1/result", RETRIED_AT + 2000)).toBe(3)
      expect(countConsecutiveLoadFailures(loadRetry, "/attempts/1/result", RETRIED_AT + 2000)).toBe(3)
    })
  })

  describe("異常系", () => {
    it("まだ押していなければ、最初の失敗として 1 を返す", () => {
      expect(countConsecutiveLoadFailures(null, "/", RETRIED_AT)).toBe(1)
    })

    it("ほかの URL で押した記録は数えない（クエリが違っても別の URL）", () => {
      expect(countConsecutiveLoadFailures(buildLoadRetry({ path: "/passages" }), "/", RETRIED_AT + 2000)).toBe(1)
      expect(countConsecutiveLoadFailures(buildLoadRetry({ path: "/passages?page=2" }), "/passages", RETRIED_AT + 2000)).toBe(1)
    })

    it("押してから 30 秒より後に出たエラーは、最初の失敗として数え直す", () => {
      expect(countConsecutiveLoadFailures(buildLoadRetry({ failureCount: 3 }), "/", RETRIED_AT + 30_001)).toBe(1)
    })
  })
})

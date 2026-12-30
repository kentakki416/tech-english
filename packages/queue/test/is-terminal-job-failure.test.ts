import { UnrecoverableError } from "bullmq"

import { forTesting } from "../src/bullmq/queue"

const { isTerminalJobFailure } = forTesting

describe("isTerminalJobFailure", () => {
  describe("正常系", () => {
    it("試行が残っていれば false", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 1,
        error: new Error("transient"),
        maxAttempts: 3,
      })

      expect(result).toBe(false)
    })

    it("試行を使い切ったら true", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 3,
        error: new Error("transient"),
        maxAttempts: 3,
      })

      expect(result).toBe(true)
    })

    it("UnrecoverableError なら初回の失敗でも true", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 1,
        error: new UnrecoverableError("cannot recover"),
        maxAttempts: 3,
      })

      expect(result).toBe(true)
    })
  })

  describe("境界値", () => {
    it("最後の試行の 1 つ前の失敗なら false", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 2,
        error: new Error("transient"),
        maxAttempts: 3,
      })

      expect(result).toBe(false)
    })

    it("attempts が 1 なら初回の失敗で true", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 1,
        error: new Error("transient"),
        maxAttempts: 1,
      })

      expect(result).toBe(true)
    })

    // failed イベントで job が取れないと、attemptsMade は 0 になる
    it("attemptsMade が 0 なら false", () => {
      const result = isTerminalJobFailure({
        attemptsMade: 0,
        error: new Error("transient"),
        maxAttempts: 1,
      })

      expect(result).toBe(false)
    })
  })
})

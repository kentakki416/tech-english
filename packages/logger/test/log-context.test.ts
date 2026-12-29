import { logContext } from "../src/context"
import type { ILogger } from "../src/interface"
import { PinoLogger } from "../src/pino-logger"

import { captureJsonLines, JSON_LOGGER_CASES } from "./helpers"

/**
 * 1 つのログのコンテキスト（requestId と userId）の中で、metadata を付けたログと付けないログを 1 行ずつ出す
 */
const logTwiceInOneContext = (logger: ILogger) => {
  logContext.run({ requestId: "request-1", userId: 42 }, () => {
    logger.info("API Request Received", { duration: 0, ip: "203.0.113.1", method: "GET" })
    logger.warn("Web client IP secret mismatch")
  })
}

describe("ログのコンテキスト", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production")
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  describe("正常系", () => {
    it.each(JSON_LOGGER_CASES)("$loggerType: 前のログの metadata は後のログに付かず、requestId と userId は両方に付く", ({ captureLines, createLogger, messageKey }) => {
      const lines = captureLines()

      logTwiceInOneContext(createLogger())

      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatchObject({ duration: 0, ip: "203.0.113.1", method: "GET", requestId: "request-1", userId: 42 })
      expect(lines[1]).toMatchObject({ [messageKey]: "Web client IP secret mismatch", requestId: "request-1", userId: 42 })
      expect(lines[1]).not.toHaveProperty("duration")
      expect(lines[1]).not.toHaveProperty("ip")
      expect(lines[1]).not.toHaveProperty("method")
    })

    it("pino: ログのコンテキストの外で出すログには requestId と userId が付かない", () => {
      const lines = captureJsonLines(process.stdout)

      new PinoLogger().info("worker started")

      expect(lines).toHaveLength(1)
      expect(lines[0]).not.toHaveProperty("requestId")
      expect(lines[0]).not.toHaveProperty("userId")
    })
  })
})

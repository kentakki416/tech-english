import { type LogContext, logContext } from "../src/context"
import type { ILogger } from "../src/interface"
import { PinoLogger } from "../src/pino-logger"

import { captureJsonLines, JSON_LOGGER_CASES } from "./helpers"

/**
 * 1 つのログのコンテキスト（requestId と userId）の中で、metadata を付けたログと付けないログを 1 行ずつ出し、使ったコンテキストを返す
 */
const logTwiceInOneContext = (logger: ILogger): LogContext => {
  const context = { requestId: "request-1", userId: 42 }
  logContext.run(context, () => {
    logger.info("API Request Received", { duration: 0, ip: "203.0.113.1", method: "GET" })
    logger.warn("Web client IP secret mismatch")
  })
  return context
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
    it.each(JSON_LOGGER_CASES)("$loggerType: 前のログの metadata は後のログにもコンテキストにも残らず、requestId と userId は両方に付く", ({ captureLines, createLogger, messageKey }) => {
      const lines = captureLines()

      const context = logTwiceInOneContext(createLogger())

      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatchObject({ duration: 0, ip: "203.0.113.1", method: "GET", requestId: "request-1", userId: 42 })
      expect(lines[1]).toMatchObject({ [messageKey]: "Web client IP secret mismatch", requestId: "request-1", userId: 42 })
      expect(lines[1]).not.toHaveProperty("duration")
      expect(lines[1]).not.toHaveProperty("ip")
      expect(lines[1]).not.toHaveProperty("method")
      expect(context).toEqual({ requestId: "request-1", userId: 42 })
    })

    it.each(JSON_LOGGER_CASES)("$loggerType: 伏せた metadata と error は、後のログにもコンテキストにも残らない", ({ captureLines, createLogger, messageKey }) => {
      const lines = captureLines()
      const logger = createLogger()
      const context = { requestId: "request-1", userId: 42 }

      logContext.run(context, () => {
        logger.warn("login failed", { contact: "taro@example.com", password: "plain-password" })
        logger.error("query failed", new Error("Failed query: select 1\nparams: taro@example.com"))
        logger.info("API Request Completed")
      })

      expect(lines).toHaveLength(3)
      expect(JSON.stringify(lines)).not.toContain("taro@example.com")
      expect(JSON.stringify(lines)).not.toContain("plain-password")
      expect(lines[0]).toMatchObject({ contact: "[REDACTED]", password: "[REDACTED]", requestId: "request-1", userId: 42 })
      expect(lines[1]).not.toHaveProperty("contact")
      expect(lines[1]).not.toHaveProperty("password")
      expect(lines[2]).toMatchObject({ [messageKey]: "API Request Completed", requestId: "request-1", userId: 42 })
      expect(lines[2]).not.toHaveProperty("contact")
      expect(lines[2]).not.toHaveProperty("password")
      expect(lines[2]).not.toHaveProperty("err")
      expect(lines[2]).not.toHaveProperty("error")
      expect(lines[2]).not.toHaveProperty("stack")
      expect(context).toEqual({ requestId: "request-1", userId: 42 })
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

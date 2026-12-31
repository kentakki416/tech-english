import { JSON_LOGGER_CASES } from "./helpers"

const JWT = "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjF9.c2lnbmF0dXJl"

const CHROME_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

describe("ロガーが伏せる値", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production")
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  describe("正常系", () => {
    it.each(JSON_LOGGER_CASES)("$loggerType: message と metadata の中の email・JWT・Bearer トークンを伏せる", ({ captureLines, createLogger, messageKey }) => {
      const lines = captureLines()

      createLogger().warn("login failed for taro@example.com", { authHeader: `Bearer ${JWT}`, contact: { email: "taro@example.com" } })

      expect(JSON.stringify(lines)).not.toContain("taro@example.com")
      expect(JSON.stringify(lines)).not.toContain(JWT)
      expect(lines[0]).toMatchObject({
        authHeader: "Bearer [REDACTED]",
        contact: { email: "[REDACTED]" },
        [messageKey]: "login failed for [REDACTED]",
      })
    })

    it.each(JSON_LOGGER_CASES)("$loggerType: error の message と stack の中の email を伏せる", ({ captureLines, createLogger }) => {
      const lines = captureLines()

      createLogger().error("query failed", new Error("Failed query: select 1\nparams: taro@example.com"))

      expect(lines).toHaveLength(1)
      expect(JSON.stringify(lines)).not.toContain("taro@example.com")
      expect(JSON.stringify(lines)).toContain("params: [REDACTED]")
    })

    it.each(JSON_LOGGER_CASES)("$loggerType: 機密キーの値は、今までどおり伏せる", ({ captureLines, createLogger }) => {
      const lines = captureLines()

      createLogger().info("signed in", { password: "plain-password" })

      expect(JSON.stringify(lines)).not.toContain("plain-password")
      expect(lines[0]).toMatchObject({ password: "[REDACTED]" })
    })

    it.each(JSON_LOGGER_CASES)("$loggerType: api のアクセスログの path・userAgent・ip は変えずに出し、metadata の Date は ISO 8601 の文字列で出す", ({ captureLines, createLogger }) => {
      const lines = captureLines()

      createLogger().info("API Request Received", {
        duration: 0,
        ip: "203.0.113.1",
        method: "POST",
        path: "/api/attempt/1234/submit",
        startedAt: new Date("2026-12-30T09:15:42.123Z"),
        userAgent: CHROME_USER_AGENT,
      })

      expect(lines[0]).toMatchObject({
        duration: 0,
        ip: "203.0.113.1",
        method: "POST",
        path: "/api/attempt/1234/submit",
        startedAt: "2026-12-30T09:15:42.123Z",
        userAgent: CHROME_USER_AGENT,
      })
    })
  })
})

import { ConsoleLogger } from "../src/console-logger"
import { logContext } from "../src/context"
import type { ILogger } from "../src/interface"
import { PinoLogger } from "../src/pino-logger"
import { WinstonLogger } from "../src/winston-logger"

type LogLine = Record<string, unknown>

type WriteFn = (chunk: string | Uint8Array) => boolean

/**
 * write を差し替え、書かれたログの JSON を順に貯める配列を返す
 */
const captureJsonLines = (stream: { write: WriteFn }): LogLine[] => {
  const lines: LogLine[] = []
  vi.spyOn(stream, "write").mockImplementation((chunk) => {
    lines.push(JSON.parse(String(chunk)) as LogLine)
    return true
  })
  return lines
}

/**
 * console.log と console.warn を差し替え、出されたログの JSON を順に貯める配列を返す
 */
const captureConsoleJsonLines = (): LogLine[] => {
  const lines: LogLine[] = []
  /**
   * console に渡された JSON の文字列を読み、lines に足す
   */
  const pushLine = (line: unknown) => {
    lines.push(JSON.parse(String(line)) as LogLine)
  }
  vi.spyOn(console, "log").mockImplementation(pushLine)
  vi.spyOn(console, "warn").mockImplementation(pushLine)
  return lines
}

/**
 * winston の Console の出し先を差し替え、出されたログの JSON を順に貯める配列を返す
 */
const captureWinstonJsonLines = (): LogLine[] => {
  /**
   * winston の Console の出し先は、console._stdout があればその write、無ければ console.log
   */
  const consoleStdout = (console as unknown as { _stdout?: { write: WriteFn } })._stdout
  return consoleStdout ? captureJsonLines(consoleStdout) : captureConsoleJsonLines()
}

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
    /**
     * winston は production のときだけ JSON で出す。3 つのロガーの出力を同じく JSON として読むため
     */
    vi.stubEnv("NODE_ENV", "production")
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  describe("正常系", () => {
    it.each([
      { captureLines: () => captureJsonLines(process.stdout), createLogger: () => new PinoLogger(), loggerType: "pino", messageKey: "msg" },
      { captureLines: captureConsoleJsonLines, createLogger: () => new ConsoleLogger(), loggerType: "console", messageKey: "message" },
      { captureLines: captureWinstonJsonLines, createLogger: () => new WinstonLogger(), loggerType: "winston", messageKey: "message" },
    ])("$loggerType: 前のログの metadata は後のログに付かず、requestId と userId は両方に付く", ({ captureLines, createLogger, messageKey }) => {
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

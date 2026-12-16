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
    it("pino: 前のログの metadata は後のログに付かず、requestId と userId は両方に付く", () => {
      const lines = captureJsonLines(process.stdout)

      logTwiceInOneContext(new PinoLogger())

      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatchObject({ duration: 0, ip: "203.0.113.1", method: "GET", requestId: "request-1", userId: 42 })
      expect(lines[1]).toMatchObject({ msg: "Web client IP secret mismatch", requestId: "request-1", userId: 42 })
      expect(lines[1]).not.toHaveProperty("duration")
      expect(lines[1]).not.toHaveProperty("ip")
      expect(lines[1]).not.toHaveProperty("method")
    })

    it("console: 前のログの metadata は後のログに付かず、requestId と userId は両方に付く", () => {
      const lines = captureConsoleJsonLines()

      logTwiceInOneContext(new ConsoleLogger())

      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatchObject({ duration: 0, ip: "203.0.113.1", method: "GET", requestId: "request-1", userId: 42 })
      expect(lines[1]).toMatchObject({ message: "Web client IP secret mismatch", requestId: "request-1", userId: 42 })
      expect(lines[1]).not.toHaveProperty("duration")
      expect(lines[1]).not.toHaveProperty("ip")
      expect(lines[1]).not.toHaveProperty("method")
    })

    it("winston: 前のログの metadata は後のログに付かず、requestId と userId は両方に付く", () => {
      /**
       * winston の Console の出し先は、console._stdout があればその write、無ければ console.log
       */
      const consoleStdout = (console as unknown as { _stdout?: { write: WriteFn } })._stdout
      const lines = consoleStdout ? captureJsonLines(consoleStdout) : captureConsoleJsonLines()

      logTwiceInOneContext(new WinstonLogger())

      expect(lines).toHaveLength(2)
      expect(lines[0]).toMatchObject({ duration: 0, ip: "203.0.113.1", method: "GET", requestId: "request-1", userId: 42 })
      expect(lines[1]).toMatchObject({ message: "Web client IP secret mismatch", requestId: "request-1", userId: 42 })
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

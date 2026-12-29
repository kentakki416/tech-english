import { ConsoleLogger } from "../src/console-logger"
import type { ILogger } from "../src/interface"
import { PinoLogger } from "../src/pino-logger"
import { WinstonLogger } from "../src/winston-logger"

export type LogLine = Record<string, unknown>

type WriteFn = (chunk: string | Uint8Array) => boolean

/**
 * write を差し替え、書かれたログの JSON を順に貯める配列を返す
 */
export const captureJsonLines = (stream: { write: WriteFn }): LogLine[] => {
  const lines: LogLine[] = []
  vi.spyOn(stream, "write").mockImplementation((chunk) => {
    lines.push(JSON.parse(String(chunk)) as LogLine)
    return true
  })
  return lines
}

/**
 * console.log・console.warn・console.error を差し替え、出されたログの JSON を順に貯める配列を返す
 */
export const captureConsoleJsonLines = (): LogLine[] => {
  const lines: LogLine[] = []
  /**
   * console に渡された JSON の文字列を読み、lines に足す
   */
  const pushLine = (line: unknown) => {
    lines.push(JSON.parse(String(line)) as LogLine)
  }
  vi.spyOn(console, "log").mockImplementation(pushLine)
  vi.spyOn(console, "warn").mockImplementation(pushLine)
  vi.spyOn(console, "error").mockImplementation(pushLine)
  return lines
}

/**
 * winston の Console の出し先を差し替え、出されたログの JSON を順に貯める配列を返す
 */
export const captureWinstonJsonLines = (): LogLine[] => {
  /**
   * winston の Console の出し先は、console._stdout があればその write、無ければ console.log
   */
  const consoleStdout = (console as unknown as { _stdout?: { write: WriteFn } })._stdout
  return consoleStdout ? captureJsonLines(consoleStdout) : captureConsoleJsonLines()
}

/**
 * JSON で出す 3 つのロガー（pino・console・winston）ごとに、出したログの読み方・作り方・文のキーをまとめた一覧。
 * winston は NODE_ENV が production のときだけ JSON で出すので、NODE_ENV を production にしてから使う
 */
export const JSON_LOGGER_CASES: {
  captureLines: () => LogLine[]
  createLogger: () => ILogger
  loggerType: string
  messageKey: string
}[] = [
  { captureLines: () => captureJsonLines(process.stdout), createLogger: () => new PinoLogger(), loggerType: "pino", messageKey: "msg" },
  { captureLines: captureConsoleJsonLines, createLogger: () => new ConsoleLogger(), loggerType: "console", messageKey: "message" },
  { captureLines: captureWinstonJsonLines, createLogger: () => new WinstonLogger(), loggerType: "winston", messageKey: "message" },
]

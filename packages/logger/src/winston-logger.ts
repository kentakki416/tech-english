import { createLogger, format, transports } from "winston"

import { LOG_LEVEL, NODE_ENV } from "./const"
import { logContext } from "./context"
import type { ILogger, LogMetadata } from "./interface"
import { redactMetadata, redactSensitiveText } from "./redact"

type NodeEnv = typeof NODE_ENV[keyof typeof NODE_ENV]

const { combine, timestamp, errors, json, simple, colorize } = format

export class WinstonLogger implements ILogger {
  private _logger: ReturnType<typeof createLogger>

  /**
   * winston のロガーを作る。NODE_ENV が production なら info 以上を JSON で、それ以外は debug 以上を人が読む形で、Console に出す
   */
  constructor() {
    const env = (process.env.NODE_ENV || NODE_ENV.DEV) as NodeEnv
    const logLevel = env === NODE_ENV.PRD ? LOG_LEVEL.INFO : LOG_LEVEL.DEBUG

    /**
     * 本番は CloudWatch Logs などで処理しやすい JSON 形式、それ以外は人が読みやすい形式にする
     */
    const consoleFormat =
      env === NODE_ENV.PRD
        ? combine(errors({ stack: true }), timestamp(), json())
        : combine(errors({ stack: true }), timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), colorize(), simple())

    this._logger = createLogger({
      exitOnError: false,
      format: combine(errors({ stack: true }), timestamp()),
      level: logLevel,
      transports: [
        /**
         * Console 出力（stdout/stderr）
         * クラウド環境では自動的に収集される
         */
        new transports.Console({
          format: consoleFormat,
        }),
      ],
    })
  }

  /**
   * いまのログのコンテキスト（logContext）があれば、それを付けた子のロガーを返す。無ければ元のロガーを返す
   */
  private _getLogger(): ReturnType<typeof createLogger> {
    const context = logContext.getStore()
    if (context) {
      return this._logger.child(context)
    }
    return this._logger
  }

  /**
   * debug のログを、message と metadata の機密キーの値・email・JWT などを伏せて winston で出す
   */
  public debug(message: string, metadata?: LogMetadata): void {
    this._getLogger().debug(redactSensitiveText(message), redactMetadata(metadata))
  }

  /**
   * info のログを、message と metadata の機密キーの値・email・JWT などを伏せて winston で出す
   */
  public info(message: string, metadata?: LogMetadata): void {
    this._getLogger().info(redactSensitiveText(message), redactMetadata(metadata))
  }

  /**
   * warn のログを、message と metadata の機密キーの値・email・JWT などを伏せて winston で出す
   */
  public warn(message: string, metadata?: LogMetadata): void {
    this._getLogger().warn(redactSensitiveText(message), redactMetadata(metadata))
  }

  /**
   * error のログを、message と metadata の機密キーの値・email・JWT などを伏せて winston で出す。error を渡すと、その message と stack も
   * 伏せて metadata に入れる
   */
  public error(message: string, error?: Error, metadata?: LogMetadata): void {
    if (error) {
      this._getLogger().error(redactSensitiveText(message), redactMetadata({
        error: error.message,
        stack: error.stack,
        ...metadata,
      }))
    } else {
      this._getLogger().error(redactSensitiveText(message), redactMetadata(metadata))
    }
  }
}

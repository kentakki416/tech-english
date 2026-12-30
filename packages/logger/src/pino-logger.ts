import pino from "pino"

import { LOG_LEVEL, NODE_ENV } from "./const"
import { logContext } from "./context"
import type { ILogger, LogMetadata } from "./interface"
import { buildPinoRedactPaths, redactMetadata, redactSensitiveText } from "./redact"

type NodeEnv = typeof NODE_ENV[keyof typeof NODE_ENV]

export class PinoLogger implements ILogger {
  private _logger: pino.Logger

  /**
   * pino のロガーを作る。NODE_ENV が production なら info 以上、それ以外は debug 以上を出し、development だけ pino-pretty で整えて出す
   */
  constructor() {
    const env = (process.env.NODE_ENV || NODE_ENV.DEV) as NodeEnv
    const logLevel = env === NODE_ENV.PRD ? LOG_LEVEL.INFO : LOG_LEVEL.DEBUG

    this._logger = pino(
      {
        base: {
          env: env,
        },
        level: logLevel,
        // ログ 1 件ごとに、いまのログのコンテキスト（logContext）を足す
        mixin: () => {
          // pino は mixin が返したオブジェクトに、そのログの metadata を書き込む。ストアをそのまま返すと
          // metadata がストアに残り、同じコンテキストで後に出すログにも付く
          return { ...logContext.getStore() }
        },
        // metadata は各メソッドで redactMetadata を通すが、mixin で足すログのコンテキストは通らないので、機密キーはキーのパスでも伏せる
        redact: {
          censor: "[REDACTED]",
          paths: buildPinoRedactPaths(),
        },
        timestamp: pino.stdTimeFunctions.isoTime,
      },
      env === NODE_ENV.DEV
        ? pino.transport({
          options: {
            colorize: true,
            ignore: "pid,hostname",
            translateTime: "yyyy-mm-dd HH:MM:ss",
          },
          target: "pino-pretty",
          // worker thread は本体の起動フラグ（`--import` で先に読むファイル）を引き継ぐが、tsx は worker thread では
          // TypeScript を読めるようにしないため、引き継ぐと worker thread が起動時に落ちる。pino-pretty はどのフラグも要らない
          worker: { execArgv: [] },
        })
        : process.stdout
    )
  }

  /**
   * debug のログを、message と metadata の中の email・JWT などを伏せて pino で出す
   */
  public debug(message: string, metadata?: LogMetadata): void {
    this._logger.debug(redactMetadata(metadata) || {}, redactSensitiveText(message))
  }

  /**
   * info のログを、message と metadata の中の email・JWT などを伏せて pino で出す
   */
  public info(message: string, metadata?: LogMetadata): void {
    this._logger.info(redactMetadata(metadata) || {}, redactSensitiveText(message))
  }

  /**
   * warn のログを、message と metadata の中の email・JWT などを伏せて pino で出す
   */
  public warn(message: string, metadata?: LogMetadata): void {
    this._logger.warn(redactMetadata(metadata) || {}, redactSensitiveText(message))
  }

  /**
   * error のログを、message・metadata・error の message と stack の中の email・JWT などを伏せて pino で出す。
   * error を渡すと、その message と stack を err に入れる
   */
  public error(message: string, error?: Error, metadata?: LogMetadata): void {
    if (error) {
      this._logger.error(
        redactMetadata({
          err: {
            message: error.message,
            stack: error.stack,
          },
          ...metadata,
        }),
        redactSensitiveText(message)
      )
    } else {
      this._logger.error(redactMetadata(metadata) || {}, redactSensitiveText(message))
    }
  }
}

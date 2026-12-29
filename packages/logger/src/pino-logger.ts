import pino from "pino"

import { LOG_LEVEL, NODE_ENV } from "./const"
import { logContext } from "./context"
import type { ILogger, LogMetadata } from "./interface"
import { buildPinoRedactPaths, redactMetadata, redactSensitiveText } from "./redact"

type NodeEnv = typeof NODE_ENV[keyof typeof NODE_ENV]

export class PinoLogger implements ILogger {
  private _logger: pino.Logger

  /**
   * pino のロガーを作る。NODE_ENV が production なら info 以上、それ以外は debug 以上を出し、development だけ pino-pretty で整えて出す。
   * ログごとにログのコンテキスト（logContext）を足し、機密キーをマスクする
   */
  constructor() {
    const env = (process.env.NODE_ENV || NODE_ENV.DEV) as NodeEnv
    const logLevel = env === NODE_ENV.PRD ? LOG_LEVEL.INFO : LOG_LEVEL.DEBUG

    /**
     * 開発環境 (development) のみ pino-pretty で可読性向上。
     * 本番 (production) / テスト (test) / その他は JSON 形式で stdout に出力する。
     * test で pino-pretty を使うと worker thread が起動し、vitest で
     * 「open handle / プロセスが exit しない」やログノイズの原因になるため除外する。
     */
    this._logger = pino(
      {
        base: {
          env: env,
        },
        level: logLevel,
        /**
         * ログ 1 件ごとに、いまのログのコンテキスト（logContext）の写しを返す
         */
        mixin: () => {
          /**
           * pino は mixin が返したオブジェクトに、そのログの metadata を書き込む。ストアをそのまま返すと
           * metadata がストアに残り、同じコンテキストで後に出すログにも付く
           */
          return { ...logContext.getStore() }
        },
        /**
         * accessToken / refreshToken / password 等を誤って metadata に含めても
         * 平文で出さないよう、native redact でマスクする。
         */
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
          /**
           * worker thread は本体の起動フラグ（`--import` で先に読むファイル）を引き継ぐが、tsx は worker thread では
           * TypeScript を読めるようにしないため、引き継ぐと worker thread が起動時に落ちる。pino-pretty はどのフラグも要らない
           */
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

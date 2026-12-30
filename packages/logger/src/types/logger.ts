import type { LOGGER_TYPE, NODE_ENV } from "../const/logger"

export interface LogContext {
  adminId?: number
  requestId?: string
  userId?: number | string
}

export type LogMetadata = Record<string, unknown>

export type LoggerType = typeof LOGGER_TYPE[keyof typeof LOGGER_TYPE]

export type NodeEnv = typeof NODE_ENV[keyof typeof NODE_ENV]

export interface Logger {
  /**
   * 調べものに使う詳細なログを出す
   */
  debug(message: string, metadata?: LogMetadata): void

  /**
   * 通常の動きを記録するログを出す
   */
  info(message: string, metadata?: LogMetadata): void

  /**
   * 処理は続けられる異常を記録するログを出す
   */
  warn(message: string, metadata?: LogMetadata): void

  /**
   * 失敗を記録するログを出す。Error オブジェクトを渡すと、スタックトレースも記録される
   */
  error(message: string, error?: Error, metadata?: LogMetadata): void
}

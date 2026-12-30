/* eslint-disable no-console */
import { logContext } from "./context"
import { redactMetadata, redactSensitiveText } from "./redact"
import type { LogMetadata, Logger } from "./types/logger"

export class ConsoleLogger implements Logger {
  /**
   * ログ 1 件を、レベル・文・時刻・ログのコンテキスト（logContext）と metadata をまとめた JSON の文字列にする。
   * 文と metadata は、機密キーの値と email・JWT などを伏せる
   */
  private _formatLog(level: string, message: string, metadata?: LogMetadata): string {
    const timestamp = new Date().toISOString()
    const context = logContext.getStore()

    const baseLog = {
      level,
      message: redactSensitiveText(message),
      timestamp,
      ...context,
    }

    const safeMetadata = redactMetadata(metadata)
    if (safeMetadata && Object.keys(safeMetadata).length > 0) {
      return JSON.stringify({ ...baseLog, ...safeMetadata })
    }

    return JSON.stringify(baseLog)
  }

  /**
   * debug のログを console.log に JSON で出す
   */
  public debug(message: string, metadata?: LogMetadata): void {
    console.log(this._formatLog("debug", message, metadata))
  }

  /**
   * info のログを console.log に JSON で出す
   */
  public info(message: string, metadata?: LogMetadata): void {
    console.log(this._formatLog("info", message, metadata))
  }

  /**
   * warn のログを console.warn に JSON で出す
   */
  public warn(message: string, metadata?: LogMetadata): void {
    console.warn(this._formatLog("warn", message, metadata))
  }

  /**
   * error のログを console.error に JSON で出す。error を渡すと、その message と stack も metadata に入れる
   */
  public error(message: string, error?: Error, metadata?: LogMetadata): void {
    if (error) {
      const errorMetadata = {
        error: error.message,
        stack: error.stack,
        ...metadata,
      }
      console.error(this._formatLog("error", message, errorMetadata))
    } else {
      console.error(this._formatLog("error", message, metadata))
    }
  }
}

import type { ILogger, LogMetadata } from "./interface"

export class SilentLogger implements ILogger {
  /**
   * debug のログを出さずに捨てる
   */
  public debug(_message: string, _metadata?: LogMetadata): void {
    // 何もしない
  }

  /**
   * info のログを出さずに捨てる
   */
  public info(_message: string, _metadata?: LogMetadata): void {
    // 何もしない
  }

  /**
   * warn のログを出さずに捨てる
   */
  public warn(_message: string, _metadata?: LogMetadata): void {
    // 何もしない
  }

  /**
   * error のログを出さずに捨てる
   */
  public error(_message: string, _error?: Error, _metadata?: LogMetadata): void {
    // 何もしない
  }
}

export type LogMetadata = Record<string, unknown>

export interface ILogger {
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

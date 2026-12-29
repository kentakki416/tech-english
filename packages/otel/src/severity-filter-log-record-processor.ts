import type { Context, SeverityNumber } from "@opentelemetry/api"
import type { LogRecordProcessor, ReadWriteLogRecord } from "@opentelemetry/sdk-logs"

export class SeverityFilterLogRecordProcessor implements LogRecordProcessor {
  private readonly _inner: LogRecordProcessor
  private readonly _minSeverity: SeverityNumber

  /**
   * 重要度（severityNumber）が minSeverity 以上のログだけを inner に渡す processor を作る
   */
  constructor(minSeverity: SeverityNumber, inner: LogRecordProcessor) {
    this._inner = inner
    this._minSeverity = minSeverity
  }

  /**
   * 中の processor が溜めたログを送り切る
   */
  public async forceFlush(): Promise<void> {
    return this._inner.forceFlush()
  }

  /**
   * 重要度が minSeverity 以上のログだけを中の processor に渡す。重要度の無いログは捨てる
   */
  public onEmit(logRecord: ReadWriteLogRecord, context?: Context): void {
    if (logRecord.severityNumber === undefined) return
    if (logRecord.severityNumber < this._minSeverity) return
    this._inner.onEmit(logRecord, context)
  }

  /**
   * 中の processor を止める
   */
  public async shutdown(): Promise<void> {
    return this._inner.shutdown()
  }
}

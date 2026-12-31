import { SeverityNumber } from "@opentelemetry/api"
import type { LogRecordProcessor, ReadWriteLogRecord } from "@opentelemetry/sdk-logs"

import { SeverityFilterLogRecordProcessor } from "../src/severity-filter-log-record-processor"

/**
 * 渡されたログを数えられる、中の processor の fake を作る
 */
const createInnerProcessor = () => ({
  forceFlush: vi.fn(async () => undefined),
  onEmit: vi.fn(),
  shutdown: vi.fn(async () => undefined),
}) satisfies LogRecordProcessor

/**
 * severityNumber だけを持つログの記録を作る
 */
const buildLogRecord = (severityNumber: SeverityNumber | undefined) =>
  ({ severityNumber }) as ReadWriteLogRecord

describe("SeverityFilterLogRecordProcessor", () => {
  describe("onEmit", () => {
    it.each([
      ["WARN", SeverityNumber.WARN],
      ["WARN4", SeverityNumber.WARN4],
      ["ERROR", SeverityNumber.ERROR],
      ["FATAL", SeverityNumber.FATAL],
    ])("しきい値が WARN のとき、%s のログを中の processor に渡す", (_name, severityNumber) => {
      const inner = createInnerProcessor()
      const processor = new SeverityFilterLogRecordProcessor(SeverityNumber.WARN, inner)
      const logRecord = buildLogRecord(severityNumber)

      processor.onEmit(logRecord)

      expect(inner.onEmit).toHaveBeenCalledWith(logRecord, undefined)
    })

    it.each([
      ["DEBUG", SeverityNumber.DEBUG],
      ["INFO", SeverityNumber.INFO],
      ["INFO4", SeverityNumber.INFO4],
    ])("しきい値が WARN のとき、%s のログは中の processor に渡さない", (_name, severityNumber) => {
      const inner = createInnerProcessor()
      const processor = new SeverityFilterLogRecordProcessor(SeverityNumber.WARN, inner)

      processor.onEmit(buildLogRecord(severityNumber))

      expect(inner.onEmit).not.toHaveBeenCalled()
    })

    it("severityNumber の無いログは、中の processor に渡さない", () => {
      const inner = createInnerProcessor()
      const processor = new SeverityFilterLogRecordProcessor(SeverityNumber.DEBUG, inner)

      processor.onEmit(buildLogRecord(undefined))

      expect(inner.onEmit).not.toHaveBeenCalled()
    })
  })

  it("forceFlush を中の processor に渡す", async () => {
    const inner = createInnerProcessor()
    const processor = new SeverityFilterLogRecordProcessor(SeverityNumber.WARN, inner)

    await processor.forceFlush()

    expect(inner.forceFlush).toHaveBeenCalledTimes(1)
  })

  it("shutdown を中の processor に渡す", async () => {
    const inner = createInnerProcessor()
    const processor = new SeverityFilterLogRecordProcessor(SeverityNumber.WARN, inner)

    await processor.shutdown()

    expect(inner.shutdown).toHaveBeenCalledTimes(1)
  })
})

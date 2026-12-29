import { isTelemetryStarted, startTelemetry } from "../src/telemetry"

vi.mock("node:worker_threads", () => ({ isMainThread: false }))

describe("startTelemetry（worker thread）", () => {
  it("worker thread から呼ぶと、endpoint があっても SDK を起動しない", () => {
    startTelemetry({
      endpoint: "http://localhost:4318",
      exportLogLevel: "warn",
      sdkDisabled: false,
      serviceName: "test",
      serviceVersion: undefined,
    })

    expect(isTelemetryStarted()).toBe(false)
  })
})

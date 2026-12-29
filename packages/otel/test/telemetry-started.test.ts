import { trace } from "@opentelemetry/api"

import { forTesting, isTelemetryStarted, shutdownTelemetry, startTelemetry } from "../src/telemetry"

import { registerTsRequireResolution } from "./support/resolve-ts-require"

const { getStartedSdk } = forTesting

/**
 * SDK を実際に起動すると、このプロセスで読み込むモジュールに計装が掛かる。起動するテストはこのファイルにだけ置く
 */
describe("startTelemetry（起動する条件）", () => {
  beforeAll(() => {
    registerTsRequireResolution()
    /**
     * 止めるときに送るメトリクスが無いようにする。送り先が無いと、送信を待って上限の 5 秒まで止まらない
     */
    vi.stubEnv("OTEL_METRICS_EXPORTER", "none")
  })

  afterAll(async () => {
    await shutdownTelemetry()
    vi.unstubAllEnvs()
  })

  const options = {
    endpoint: "http://localhost:4318",
    exportLogLevel: "warn",
    sdkDisabled: false,
    serviceName: "test",
    serviceVersion: "abc123def456",
  } as const

  it("endpoint があり sdkDisabled が false なら SDK を起動し、2 回目の呼び出しでは作り直さない", () => {
    startTelemetry(options)
    const firstSdk = getStartedSdk()
    startTelemetry(options)

    expect(isTelemetryStarted()).toBe(true)
    expect(getStartedSdk()).toBe(firstSdk)
    expect(trace.getTracer("test").startSpan("recorded").isRecording()).toBe(true)
  })

  it("serviceVersion を、送る span の resource の service.version に入れる", () => {
    startTelemetry(options)
    /**
     * SDK が作る span は resource を持つが、API の Span の型には無いので、SDK の span の形として読む
     */
    const span = trace.getTracer("test").startSpan("with-version") as unknown as { resource: { attributes: Record<string, unknown> } }

    expect(span.resource.attributes["service.version"]).toBe("abc123def456")
  })

  it("shutdownTelemetry を同時に呼んでも、後から呼んでも、SDK を止めるのは 1 回だけ", async () => {
    startTelemetry(options)
    const startedSdk = getStartedSdk()
    if (startedSdk === undefined) throw new Error("SDK が起動していない")
    const shutdownSpy = vi.spyOn(startedSdk, "shutdown")

    await Promise.all([shutdownTelemetry(), shutdownTelemetry()])
    await shutdownTelemetry()

    expect(shutdownSpy).toHaveBeenCalledTimes(1)
  })
})

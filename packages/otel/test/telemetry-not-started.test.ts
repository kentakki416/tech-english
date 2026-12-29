import { forTesting, isTelemetryStarted, shutdownTelemetry, startTelemetry } from "../src/telemetry"

const { SHUTDOWN_TIMEOUT_MS, waitForShutdown } = forTesting

describe("startTelemetry（起動しない条件）", () => {
  it.each([
    ["endpoint が無い", { endpoint: undefined, sdkDisabled: false }],
    ["endpoint が空文字", { endpoint: "", sdkDisabled: false }],
    ["sdkDisabled が true", { endpoint: "http://localhost:4318", sdkDisabled: true }],
  ])("%s とき、SDK を起動しない", (_name, condition) => {
    startTelemetry({ ...condition, exportLogLevel: "warn", serviceName: "test", serviceVersion: undefined })

    expect(isTelemetryStarted()).toBe(false)
  })
})

describe("shutdownTelemetry（起動していないとき）", () => {
  it("すぐに resolve する", async () => {
    await expect(shutdownTelemetry()).resolves.toBeUndefined()
  })
})

describe("waitForShutdown", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("shutdown が resolve したら resolve する", async () => {
    await expect(waitForShutdown(Promise.resolve(), SHUTDOWN_TIMEOUT_MS)).resolves.toBeUndefined()
  })

  it("shutdown が reject しても resolve する", async () => {
    await expect(waitForShutdown(Promise.reject(new Error("export failed")), SHUTDOWN_TIMEOUT_MS)).resolves.toBeUndefined()
  })

  it("shutdown が終わらなくても、上限の時間で resolve する。上限の 1 ms 前はまだ待っている", async () => {
    vi.useFakeTimers()
    let isSettled = false
    const waiting = waitForShutdown(new Promise<void>(() => undefined), SHUTDOWN_TIMEOUT_MS).then(() => {
      isSettled = true
    })

    await vi.advanceTimersByTimeAsync(SHUTDOWN_TIMEOUT_MS - 1)
    expect(isSettled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await waiting
    expect(isSettled).toBe(true)
  })

  it("上限は 5 秒", () => {
    expect(SHUTDOWN_TIMEOUT_MS).toBe(5000)
  })
})

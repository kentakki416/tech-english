import { diag, type DiagLogger } from "@opentelemetry/api"

import { createNodeSdk } from "../src/node-sdk"

// createNodeSdk が作る計装は有効になったまま残り、このファイルで後から読み込むモジュールにも掛かるので、ほかのテストとファイルを分ける
describe("createNodeSdk", () => {
  afterEach(() => {
    diag.disable()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("OTEL_BLRP_* の値が 0 以下か数でないときは、NodeSDK が OTEL_LOG_LEVEL で登録する SDK のログの出力先に warn を出す", () => {
    vi.stubEnv("OTEL_LOG_LEVEL", "warn")
    vi.stubEnv("OTEL_BLRP_MAX_QUEUE_SIZE", "0")
    vi.stubEnv("OTEL_BLRP_SCHEDULE_DELAY", "abc")
    const warnings: string[] = []
    const recordingLogger: DiagLogger = {
      debug: () => undefined,
      error: () => undefined,
      info: () => undefined,
      verbose: () => undefined,
      warn: (message) => {
        warnings.push(message)
      },
    }
    const setLogger = diag.setLogger.bind(diag)
    // DiagConsoleLogger は読み込んだ時点の console を使い、console の spy では数えられないので、NodeSDK が登録する出力先を差し替える
    vi.spyOn(diag, "setLogger").mockImplementation((_logger, options) => setLogger(recordingLogger, options))

    createNodeSdk({ exportLogLevel: "warn", serviceName: "test", serviceVersion: undefined })

    expect(warnings).toEqual(expect.arrayContaining([
      expect.stringContaining("OTEL_BLRP_MAX_QUEUE_SIZE (0)"),
      expect.stringContaining("OTEL_BLRP_SCHEDULE_DELAY (abc)"),
    ]))
  })
})

import { isMainThread } from "node:worker_threads"

import { diag } from "@opentelemetry/api"
import type { NodeSDK } from "@opentelemetry/sdk-node"

export type TelemetryLogLevel = "debug" | "error" | "info" | "warn"

export type StartTelemetryOptions = {
  /**
   * `OTEL_EXPORTER_OTLP_ENDPOINT` の値。無いか空文字なら SDK を起動しない。起動するかの判定にだけ使い、送り先は SDK が env から読む
   */
  endpoint: string | undefined
  /**
   * OTLP で送るログの最低のレベル。stdout に出すログには効かない
   */
  exportLogLevel: TelemetryLogLevel
  sdkDisabled: boolean
  serviceName: string
  /**
   * resource の `service.version` に入れる値。無いか空文字なら付けない
   */
  serviceVersion: string | undefined
}

const SHUTDOWN_TIMEOUT_MS = 5000

let sdk: NodeSDK | undefined
let sdkShutdown: Promise<void> | undefined

/**
 * メインスレッドから呼ばれ、endpoint があり sdkDisabled でないときだけ、OTel の SDK を起動して計装を効かせる。
 * 起動した後の呼び出しは何もしない
 */
export const startTelemetry = (options: StartTelemetryOptions): void => {
  if (sdk !== undefined) return
  if (!options.endpoint || options.sdkDisabled) return
  /**
   * `NODE_OPTIONS` の `--require` は worker thread にも引き継がれる。worker thread ごとに SDK を起動すると、
   * 同じ service のメトリクスを thread の数だけ重ねて送るため、メインスレッドでだけ起動する
   */
  if (!isMainThread) return

  /**
   * 起動しない環境（min の Lambda）で SDK・exporter・計装を読み込まないように、起動するときだけ require する。
   * 本体のモジュールより先に計装を効かせるため、同期で読み込む（import() は使わない）
   */
  const { createNodeSdk } = require("./node-sdk") as typeof import("./node-sdk")
  sdk = createNodeSdk(options)
  sdk.start()
}

/**
 * startTelemetry で SDK を起動したかを返す
 */
export const isTelemetryStarted = (): boolean => sdk !== undefined

/**
 * shutdownPromise が終わるか timeoutMs が過ぎるまで待つ。失敗と時間切れは diag の warn に出し、reject しない
 */
const waitForShutdown = async (shutdownPromise: Promise<void>, timeoutMs: number): Promise<void> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), timeoutMs)
  })
  try {
    const shutdownOutcome = await Promise.race([shutdownPromise.then(() => "completed" as const), timeout])
    if (shutdownOutcome === "timeout") {
      diag.warn(`telemetry shutdown timed out after ${timeoutMs} ms`)
    }
  } catch (err: unknown) {
    diag.warn("telemetry shutdown failed", err)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 起動した SDK が溜めたトレース・ログ・メトリクスを送り切ってから止める。待つのは SHUTDOWN_TIMEOUT_MS までで、過ぎたら送り切れていなくても返る。
 * 送っている途中の要求は止めないので、返った後に exit するとその分は失われ、exit しなければその要求が終わるまでプロセスが残る。
 * 何度呼んでも SDK を止めるのは 1 回で、2 回目からは 1 回目と同じ終わりを待つ。起動していなければすぐ返る。reject しない
 */
export const shutdownTelemetry = async (): Promise<void> => {
  if (sdk === undefined) return
  sdkShutdown ??= waitForShutdown(sdk.shutdown(), SHUTDOWN_TIMEOUT_MS)
  await sdkShutdown
}

export const forTesting = { getStartedSdk: () => sdk, SHUTDOWN_TIMEOUT_MS, waitForShutdown }

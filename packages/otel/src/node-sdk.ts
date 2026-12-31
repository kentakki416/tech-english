import { context, diag, SeverityNumber } from "@opentelemetry/api"
import { isTracingSuppressed } from "@opentelemetry/core"
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-proto"
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express"
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http"
import { IORedisInstrumentation } from "@opentelemetry/instrumentation-ioredis"
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg"
import { PinoInstrumentation } from "@opentelemetry/instrumentation-pino"
import { RuntimeNodeInstrumentation } from "@opentelemetry/instrumentation-runtime-node"
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici"
import { WinstonInstrumentation } from "@opentelemetry/instrumentation-winston"
import { awsEcsDetector } from "@opentelemetry/resource-detector-aws"
import {
  defaultResource,
  detectResources,
  hostDetector,
  osDetector,
  processDetector,
  type Resource,
  resourceAttributesEnvDetector,
  resourceFromAttributes,
  serviceInstanceIdDetector,
} from "@opentelemetry/resources"
import { BatchLogRecordProcessor, type BatchLogRecordProcessorOptions, type LogRecordExporter } from "@opentelemetry/sdk-logs"
import { NodeSDK } from "@opentelemetry/sdk-node"
import { ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions"

import { SeverityFilterLogRecordProcessor } from "./severity-filter-log-record-processor"
import type { StartTelemetryOptions, TelemetryLogLevel } from "./types/telemetry"

const MIN_SEVERITY_BY_LOG_LEVEL = {
  debug: SeverityNumber.DEBUG,
  error: SeverityNumber.ERROR,
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
} as const satisfies Record<TelemetryLogLevel, SeverityNumber>

type LogBatchProcessorConfig = Pick<
  BatchLogRecordProcessorOptions,
  "exportTimeoutMillis" | "maxExportBatchSize" | "maxQueueSize" | "scheduledDelayMillis"
>

const LOG_BATCH_PROCESSOR_ENV_NAMES = [
  ["exportTimeoutMillis", "OTEL_BLRP_EXPORT_TIMEOUT"],
  ["maxExportBatchSize", "OTEL_BLRP_MAX_EXPORT_BATCH_SIZE"],
  ["maxQueueSize", "OTEL_BLRP_MAX_QUEUE_SIZE"],
  ["scheduledDelayMillis", "OTEL_BLRP_SCHEDULE_DELAY"],
] as const satisfies ReadonlyArray<readonly [keyof LogBatchProcessorConfig, string]>

/**
 * いまのコンテキストが、`suppressTracing` でトレースを止められた中なら true を返す
 */
const isTracingSuppressedInActiveContext = (): boolean => isTracingSuppressed(context.active())

/**
 * SDK に組み込むライブラリの計装を作る。Redis の span には、コマンドの引数を残さず名前だけを残す。トレースが止められている間の
 * HTTP の呼び出し（SDK が Collector に送る通信など、SDK 自身の通信）は、http と undici の計装で span もメトリクスも作らない
 */
const createInstrumentations = () => [
  new ExpressInstrumentation(),
  new HttpInstrumentation({
    // http・undici の計装は、トレースが止められている間の呼び出しでも、span を作らないだけで外への HTTP の時間のメトリクスには数える
    ignoreOutgoingRequestHook: isTracingSuppressedInActiveContext,
  }),
  new IORedisInstrumentation({
    // 既定では EVALSHA などの引数を全部残し、BullMQ のジョブの中身と、失敗したジョブのエラーのメッセージ・stack が span に入る。
    // 最初の引数（キー）だけを残す形にしないのは、ユーザー名を使わない AUTH では、最初の引数がパスワードになるため
    dbStatementSerializer: (cmdName) => cmdName,
  }),
  new PgInstrumentation(),
  new PinoInstrumentation(),
  new RuntimeNodeInstrumentation(),
  new UndiciInstrumentation({
    // 今の OTLP の exporter は http で送るが、fetch で送るように変わっても、SDK の送信を数えないようにする
    ignoreRequestHook: isTracingSuppressedInActiveContext,
  }),
  new WinstonInstrumentation(),
]

/**
 * トレース・メトリクス・ログに付ける resource を作る。serviceVersion があれば `service.version` に入れ、その上にプロセス・ホスト・ECS の
 * タスクの値と `OTEL_RESOURCE_ATTRIBUTES` の値を重ねる。`OTEL_RESOURCE_ATTRIBUTES` に同じキーがあれば、そちらを使う
 */
const createResource = (serviceVersion: string | undefined): Resource => {
  const serviceVersionResource = resourceFromAttributes(serviceVersion ? { [ATTR_SERVICE_VERSION]: serviceVersion } : {})
  // `OTEL_SERVICE_NAME` を読む detector は、値が NodeSDK の serviceName で上書きされて効かないので並べない
  const detectedResource = detectResources({
    detectors: [
      serviceInstanceIdDetector,
      processDetector,
      hostDetector,
      osDetector,
      awsEcsDetector,
      // 後ろの detector の値が優先されるので、`OTEL_RESOURCE_ATTRIBUTES` の値を使うように最後に置く
      resourceAttributesEnvDetector,
    ],
  })
  return defaultResource().merge(serviceVersionResource).merge(detectedResource)
}

/**
 * `OTEL_BLRP_*` から、ログの BatchLogRecordProcessor の設定を読む。0 より大きい数の値だけを設定に入れ、0 以下か数でない値の env の名前を
 * invalidEnvNames で返す（設定に入れなかった項目は、processor の既定値になる）
 */
const readLogBatchProcessorConfigFromEnv = (): { config: LogBatchProcessorConfig; invalidEnvNames: string[] } => {
  const config: LogBatchProcessorConfig = {}
  const invalidEnvNames: string[] = []
  for (const [option, envName] of LOG_BATCH_PROCESSOR_ENV_NAMES) {
    const rawValue = process.env[envName]?.trim()
    if (!rawValue) continue
    const value = Number(rawValue)
    // processor は 0 以下の値もそのまま使い、`OTEL_BLRP_MAX_QUEUE_SIZE=0` ならログをすべて捨てる
    if (value > 0) {
      config[option] = value
    } else {
      invalidEnvNames.push(envName)
    }
  }
  return { config, invalidEnvNames }
}

/**
 * exporter にログを送る BatchLogRecordProcessor を、`OTEL_BLRP_*` の 0 より大きい数の値で作る。
 * 0 以下か数でない値は使わずに processor の既定値にし、その env の名前を invalidEnvNames で返す
 */
const createLogBatchProcessorFromEnv = (
  exporter: LogRecordExporter,
): { invalidEnvNames: string[]; processor: BatchLogRecordProcessor } => {
  const { config, invalidEnvNames } = readLogBatchProcessorConfigFromEnv()
  return { invalidEnvNames, processor: new BatchLogRecordProcessor({ exporter, ...config }) }
}

/**
 * トレース・メトリクス・ログを OTLP（http/protobuf）で `OTEL_EXPORTER_OTLP_ENDPOINT` に送る NodeSDK を作る（起動はしない）。
 * ログは exportLogLevel 以上だけを送り、resource の `service.version` は serviceVersion があるときだけ付ける。
 * `OTEL_BLRP_*` の 0 以下か数でない値は使わずに、diag の warn に出す
 */
export const createNodeSdk = (
  options: Pick<StartTelemetryOptions, "exportLogLevel" | "serviceName" | "serviceVersion">,
): NodeSDK => {
  // NodeSDK は、ログの processor を渡すと `OTEL_BLRP_*` を読まなくなる。トレース・メトリクスと同じく env で変えられるように、ここで読む
  const { invalidEnvNames, processor: logBatchProcessor } = createLogBatchProcessorFromEnv(new OTLPLogExporter())

  const sdk = new NodeSDK({
    instrumentations: createInstrumentations(),
    logRecordProcessors: [
      new SeverityFilterLogRecordProcessor(MIN_SEVERITY_BY_LOG_LEVEL[options.exportLogLevel], logBatchProcessor),
    ],
    // detector は createResource で動かし、NodeSDK には動かさせない。resource の値を重ねる順を 1 か所に置き、
    // SDK を起動しなくても確かめられるようにするため
    autoDetectResources: false,
    resource: createResource(options.serviceVersion),
    serviceName: options.serviceName,
  })
  // diag の出力先は NodeSDK のコンストラクタが `OTEL_LOG_LEVEL` で決め、それより前の warn はどこにも出ないので、作った後に出す
  for (const envName of invalidEnvNames) {
    diag.warn(`${envName} (${process.env[envName]}) is invalid, expected number greater than 0, using default.`)
  }
  return sdk
}

export const forTesting = {
  createInstrumentations,
  createLogBatchProcessorFromEnv,
  createResource,
  readLogBatchProcessorConfigFromEnv,
}

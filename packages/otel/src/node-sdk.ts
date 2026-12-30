import { context, SeverityNumber } from "@opentelemetry/api"
import { getNumberFromEnv, isTracingSuppressed } from "@opentelemetry/core"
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
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { NodeSDK } from "@opentelemetry/sdk-node"
import { ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions"

import { SeverityFilterLogRecordProcessor } from "./severity-filter-log-record-processor"
import type { StartTelemetryOptions, TelemetryLogLevel } from "./telemetry"

const MIN_SEVERITY_BY_LOG_LEVEL = {
  debug: SeverityNumber.DEBUG,
  error: SeverityNumber.ERROR,
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
} as const satisfies Record<TelemetryLogLevel, SeverityNumber>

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
    /**
     * 既定では EVALSHA などの引数を全部残し、BullMQ のジョブの中身と、失敗したジョブのエラーのメッセージ・stack が span に入る。
     * 最初の引数（キー）だけを残す形にしないのは、ユーザー名を使わない AUTH では、最初の引数がパスワードになるため
     */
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
  /**
   * `OTEL_SERVICE_NAME` を読む detector は、値が NodeSDK の serviceName で上書きされて効かないので並べない。
   * `OTEL_RESOURCE_ATTRIBUTES` を読む detector は、ほかの detector の値と serviceVersion を env で上書きできるように最後に置く
   */
  const detectedResource = detectResources({
    detectors: [
      serviceInstanceIdDetector,
      processDetector,
      hostDetector,
      osDetector,
      awsEcsDetector,
      resourceAttributesEnvDetector,
    ],
  })
  return defaultResource().merge(serviceVersionResource).merge(detectedResource)
}

/**
 * トレース・メトリクス・ログを OTLP（http/protobuf）で `OTEL_EXPORTER_OTLP_ENDPOINT` に送る NodeSDK を作る（起動はしない）。
 * ログは exportLogLevel 以上だけを送り、resource の `service.version` は serviceVersion があるときだけ付ける
 */
export const createNodeSdk = (
  options: Pick<StartTelemetryOptions, "exportLogLevel" | "serviceName" | "serviceVersion">,
): NodeSDK => {
  /**
   * NodeSDK は、ログの processor を渡すと `OTEL_BLRP_*` を読まなくなる。トレース・メトリクスと同じく env で変えられるように、ここで読む
   */
  const logBatchProcessor = new BatchLogRecordProcessor({
    exporter: new OTLPLogExporter(),
    exportTimeoutMillis: getNumberFromEnv("OTEL_BLRP_EXPORT_TIMEOUT"),
    maxExportBatchSize: getNumberFromEnv("OTEL_BLRP_MAX_EXPORT_BATCH_SIZE"),
    maxQueueSize: getNumberFromEnv("OTEL_BLRP_MAX_QUEUE_SIZE"),
    scheduledDelayMillis: getNumberFromEnv("OTEL_BLRP_SCHEDULE_DELAY"),
  })

  return new NodeSDK({
    instrumentations: createInstrumentations(),
    logRecordProcessors: [
      new SeverityFilterLogRecordProcessor(MIN_SEVERITY_BY_LOG_LEVEL[options.exportLogLevel], logBatchProcessor),
    ],
    /**
     * detector は createResource で動かし、NodeSDK には動かさせない。resource の値を重ねる順を 1 か所に置き、
     * SDK を起動しなくても確かめられるようにするため
     */
    autoDetectResources: false,
    resource: createResource(options.serviceVersion),
    serviceName: options.serviceName,
  })
}

export const forTesting = { createInstrumentations, createResource }

import { SeverityNumber } from "@opentelemetry/api"
import { getNumberFromEnv } from "@opentelemetry/core"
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
  hostDetector,
  osDetector,
  processDetector,
  resourceAttributesEnvDetector,
  serviceInstanceIdDetector,
} from "@opentelemetry/resources"
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { NodeSDK } from "@opentelemetry/sdk-node"

import { SeverityFilterLogRecordProcessor } from "./severity-filter-log-record-processor"
import type { StartTelemetryOptions, TelemetryLogLevel } from "./telemetry"

const MIN_SEVERITY_BY_LOG_LEVEL = {
  debug: SeverityNumber.DEBUG,
  error: SeverityNumber.ERROR,
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
} as const satisfies Record<TelemetryLogLevel, SeverityNumber>

/**
 * トレース・メトリクス・ログを OTLP（http/protobuf）で `OTEL_EXPORTER_OTLP_ENDPOINT` に送る NodeSDK を作る（起動はしない）。
 * ログは exportLogLevel 以上だけを送る
 */
export const createNodeSdk = (options: Pick<StartTelemetryOptions, "exportLogLevel" | "serviceName">): NodeSDK => {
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
    instrumentations: [
      new ExpressInstrumentation(),
      new HttpInstrumentation(),
      new IORedisInstrumentation(),
      new PgInstrumentation(),
      new PinoInstrumentation(),
      new RuntimeNodeInstrumentation(),
      new UndiciInstrumentation(),
      new WinstonInstrumentation(),
    ],
    logRecordProcessors: [
      new SeverityFilterLogRecordProcessor(MIN_SEVERITY_BY_LOG_LEVEL[options.exportLogLevel], logBatchProcessor),
    ],
    /**
     * 渡すと NodeSDK の既定の detector が外れるので、既定のものも並べる。`OTEL_SERVICE_NAME` を読む detector は、
     * 値が serviceName で上書きされて効かないので並べない。`OTEL_RESOURCE_ATTRIBUTES` を読む detector は、ほかの detector の値を
     * env で上書きできるように最後に置く
     */
    resourceDetectors: [
      serviceInstanceIdDetector,
      processDetector,
      hostDetector,
      osDetector,
      awsEcsDetector,
      resourceAttributesEnvDetector,
    ],
    serviceName: options.serviceName,
  })
}

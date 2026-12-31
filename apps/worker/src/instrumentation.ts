import { startTelemetry } from "@repo/otel"

import { env } from "./env"

startTelemetry({
  endpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
  exportLogLevel: env.TELEMETRY_LOG_LEVEL,
  sdkDisabled: env.OTEL_SDK_DISABLED,
  serviceName: "worker",
  serviceVersion: env.SERVICE_VERSION,
})

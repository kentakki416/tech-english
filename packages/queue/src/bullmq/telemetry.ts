import { BullMQOtel } from "bullmq-otel"

/**
 * BullMQ の Queue・Worker に渡す、ジョブの span とメトリクスを記録する OTel の計装を作る。
 * メトリクスは作った時点の meter provider に記録し、後から起動した SDK には切り替わらないので、SDK を起動した後に呼ぶ
 */
export const createBullMQTelemetry = (): BullMQOtel =>
  new BullMQOtel({
    enableMetrics: true,
    meterName: "@repo/queue",
    tracerName: "@repo/queue",
  })

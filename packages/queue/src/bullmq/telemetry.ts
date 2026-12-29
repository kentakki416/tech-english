import { BullMQOtel } from "bullmq-otel"

/**
 * BullMQ の Queue・Worker に渡す OTel の計装を作る。ジョブを積む・処理する span と、ジョブの完了数・失敗数・処理時間などのメトリクスを記録する。
 * OTel の SDK が起動していなければ何も記録しない。
 * 作った時点の meter provider に結び付く（トレースと違い、後から起動した SDK に切り替わらない）ので、SDK を起動した後に呼ぶ
 */
export const createBullMQTelemetry = (): BullMQOtel =>
  new BullMQOtel({
    enableMetrics: true,
    meterName: "@repo/queue",
    tracerName: "@repo/queue",
  })

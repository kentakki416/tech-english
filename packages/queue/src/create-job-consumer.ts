import { startBullMQWorker } from "./bullmq/queue"
import type { JobConsumer, StartWorkerOptions } from "./types/job-consumer"
import type { QueueConnection } from "./types/queue-connection"

export type JobConsumerConfig<T> = StartWorkerOptions<T> & QueueConnection

/**
 * 設定の type に合わせて、queueName の queue のジョブを processor で処理する worker（bullmq なら BullMQ の Worker）を作り、
 * 止めるための JobConsumer を返す。作った時点でジョブを取り出し始める
 */
export const createJobConsumer = <T>(config: JobConsumerConfig<T>): JobConsumer => {
  switch (config.type) {
  case "bullmq":
    return startBullMQWorker(config.redis, {
      concurrency: config.concurrency,
      processor: config.processor,
      queueName: config.queueName,
    })
  }
}

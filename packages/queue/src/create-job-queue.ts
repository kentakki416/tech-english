import { BullMQJobQueue } from "./bullmq/queue"
import type { JobQueue } from "./types/job-queue"
import type { QueueConnection } from "./types/queue-connection"

export type JobQueueConfig = QueueConnection & {
  queueName: string
}

/**
 * 設定の type に合わせて、queueName の queue にジョブを積む JobQueue を作る（bullmq なら BullMQ の Queue）
 */
export const createJobQueue = <T>(config: JobQueueConfig): JobQueue<T> => {
  switch (config.type) {
  case "bullmq":
    return new BullMQJobQueue<T>(config.redis, config.queueName)
  }
}

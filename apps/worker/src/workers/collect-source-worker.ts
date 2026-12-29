import { COLLECT_SOURCE_QUEUE_NAME, type JobConsumer, startBullMQWorker } from "@repo/queue"
import type { Redis } from "@repo/redis"

import { collectSource } from "../jobs/collect-source"
import type { SourceCollectionRunRepository } from "../repository"
import type { CollectionRuntime } from "../runtime/collection"

/**
 * collect-source の queue のジョブでソースを収集する BullMQ の worker を起動し、consumer を返す
 */
export const startCollectSourceWorker = (
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository },
  deps: {
    loadCollectionRuntime: () => Promise<CollectionRuntime>
    now: () => Date
    redis: Redis
  },
  options: { githubToken: string | undefined; limits: { maxDocuments: number; maxPassages: number } },
): JobConsumer =>
  startBullMQWorker(deps.redis, {
    /**
     * 同時に 1 つだけ処理する（別のソースの収集は順番待ちになる）。GitHub の rate limit は token 単位で、並べても速くならないため
     */
    concurrency: 1,
    processor: collectSource(repo, { loadCollectionRuntime: deps.loadCollectionRuntime, now: deps.now }, options),
    queueName: COLLECT_SOURCE_QUEUE_NAME,
  })

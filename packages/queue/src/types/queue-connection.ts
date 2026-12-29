import type { Redis } from "@repo/redis"

/**
 * 使う queue の実装（type）と、その実装がつなぐ先の client
 */
export type QueueConnection = {
  redis: Redis
  type: "bullmq"
}

import { ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import { DatabaseHealthRepository, RedisHealthRepository } from "../repository"

export type ServiceStatus = {
  latency_ms: number
  status: "ok" | "error"
}

export type ReadinessResult = {
  database: ServiceStatus
  redis: ServiceStatus
}

/**
 * DB と Redis に ping して、それぞれの成否と応答までの時間（ms）を返す。ping の失敗は status: "error" として結果に含め、業務エラーにはしない
 */
export const checkReadiness = async (
  repo: { databaseHealthRepository: DatabaseHealthRepository; redisHealthRepository: RedisHealthRepository },
): Promise<Result<ReadinessResult>> => {
  const [database, redis] = await Promise.all([
    measureServiceStatus("Database", { healthRepository: repo.databaseHealthRepository }),
    measureServiceStatus("Redis", { healthRepository: repo.redisHealthRepository }),
  ])

  return ok({
    database,
    redis,
  })
}

/**
 * healthRepository に ping して、成否と応答までの時間（ms）を返す。失敗しても throw せず、error のログを残して status: "error" を返す
 */
const measureServiceStatus = async (
  name: string,
  repo: { healthRepository: DatabaseHealthRepository | RedisHealthRepository },
): Promise<ServiceStatus> => {
  const start = Date.now()
  try {
    await repo.healthRepository.ping()
    return {
      latency_ms: Date.now() - start,
      status: "ok",
    }
  } catch (error) {
    logger.error(
      `HealthService: ${name} check failed`,
      error instanceof Error ? error : new Error("Unknown error")
    )
    return {
      latency_ms: Date.now() - start,
      status: "error",
    }
  }
}

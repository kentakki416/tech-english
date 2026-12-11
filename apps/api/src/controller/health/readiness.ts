import { Request, Response } from "express"

import { healthReadinessResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { parseResponse } from "../../lib/parse-schema"
import { DatabaseHealthRepository, RedisHealthRepository } from "../../repository"
import * as service from "../../service"

export class HealthReadinessController {
  constructor(
    private _databaseHealthRepository: DatabaseHealthRepository,
    private _redisHealthRepository: RedisHealthRepository,
  ) {}

  /**
   * DB と Redis に繋がるかを確かめ、両方 ok なら 200、どちらかが落ちていれば warn を残して 503 で、サービスごとの状態を返す
   */
  public async execute(_req: Request, res: Response) {
    const result = await service.health.checkReadiness({
      databaseHealthRepository: this._databaseHealthRepository,
      redisHealthRepository: this._redisHealthRepository,
    })

    if (!result.ok) {
      return res.status(503).json({ error: result.error.message, status_code: 503 })
    }

    const { database, redis } = result.value
    const overallStatus = database.status === "ok" && redis.status === "ok" ? "ok" : "degraded"

    /**
     * degraded（依存サービスのいずれかが落ちている）時はアラートのため warn ログを残す
     * sendError 経由ではなく独自に 503 を返すため、ログもこの場で出す
     */
    if (overallStatus !== "ok") {
      logger.warn("Readiness degraded", {
        database: database.status,
        redis: redis.status,
      })
    }

    const response = parseResponse(healthReadinessResponseSchema, {
      services: { database, redis },
      status: overallStatus,
    })

    const statusCode = overallStatus === "ok" ? 200 : 503
    res.status(statusCode).json(response)
  }
}

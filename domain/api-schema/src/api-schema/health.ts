import { z } from "zod"

// GET /api/health

export const healthLivenessResponseSchema = z.object({
  status: z.literal("ok"),
})

export type HealthLivenessResponse = z.infer<typeof healthLivenessResponseSchema>

// GET /api/health/ready

const serviceStatusSchema = z.object({
  latency_ms: z.number(),
  status: z.enum(["ok", "error"]),
})

export const healthReadinessResponseSchema = z.object({
  services: z.object({
    database: serviceStatusSchema,
    redis: serviceStatusSchema,
  }),
  status: z.enum(["ok", "degraded"]),
})

export type HealthReadinessResponse = z.infer<typeof healthReadinessResponseSchema>

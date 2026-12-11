import { logger } from "@repo/logger"

/**
 * `pnpm dev` で cron の package が起動できたことを確かめるため、NODE_ENV を添えて info のログを出す
 */
const logCronBooted = (): void => {
  logger.info("cron package booted", { env: process.env.NODE_ENV ?? "local" })
}

logCronBooted()

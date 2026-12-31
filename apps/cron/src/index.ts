import { logger } from "@repo/logger"

/**
 * cron の package が起動できたことを示す info のログを、NODE_ENV を添えて出す
 */
const logCronBooted = (): void => {
  logger.info("cron package booted", { env: process.env.NODE_ENV ?? "local" })
}

logCronBooted()

import { readFile } from "node:fs/promises"

import { logger } from "@repo/logger"

import { env } from "../env"
import { describeDatabaseTarget, formatImportPlan, parseImportPassagesArgs, verifyDatabaseTarget } from "../lib/passage-transfer"
import { DrizzlePassageTransferRepository } from "../repository/drizzle"
import { runTask } from "../run-task"
import * as service from "../service"

runTask("import-passages", async ({ db }) => {
  const args = parseImportPassagesArgs(process.argv.slice(2))
  const target = describeDatabaseTarget(env.DATABASE_URL)
  verifyDatabaseTarget(args.target, target)
  const fileJson: unknown = JSON.parse(await readFile(args.filePath, "utf8"))
  logger.info("import-passages started", { apply: args.apply, target })

  const result = await service.passage.importPassages(
    { apply: args.apply, fileJson, now: new Date() },
    { passageTransferRepository: new DrizzlePassageTransferRepository(db) },
  )
  process.stdout.write(`${formatImportPlan(result.plan, { apply: args.apply, exportedAt: result.exportedAt, target }).join("\n")}\n`)
  logger.info("import-passages completed", { apply: args.apply, target })
})

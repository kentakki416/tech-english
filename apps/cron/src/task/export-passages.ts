import { writeFile } from "node:fs/promises"
import { resolve } from "node:path"

import { logger } from "@repo/logger"

import { env } from "../env"
import { describeDatabaseTarget, formatExportReport, parseExportPassagesArgs } from "../lib/passage-transfer"
import { DrizzlePassageTransferRepository } from "../repository/drizzle"
import { runTask } from "../run-task"
import * as service from "../service"

runTask("export-passages", async ({ db }) => {
  const args = parseExportPassagesArgs(process.argv.slice(2))
  const outPath = resolve(args.outPath)
  const sourceDatabase = describeDatabaseTarget(env.DATABASE_URL)
  logger.info("export-passages started", { outPath, passageIds: args.passageIds, sourceDatabase })

  const result = await service.passage.exportPassages(
    { exportedAt: new Date(), passageIds: args.passageIds },
    { passageTransferRepository: new DrizzlePassageTransferRepository(db) },
  )
  await writeFile(outPath, `${JSON.stringify(result.file, null, 2)}\n`)
  process.stdout.write(`${formatExportReport(result.storedPassages, result, { outPath, sourceDatabase }).join("\n")}\n`)
  logger.info("export-passages completed", { excludedCount: result.excluded.length, sourceCount: result.file.sources.length })
})

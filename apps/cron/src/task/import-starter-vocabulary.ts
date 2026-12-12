import { logger } from "@repo/logger"
import { loadStarterVocabularyCatalog } from "@repo/starter-vocabulary"

import { env } from "../env"
import { DrizzleStarterVocabularyRepository } from "../repository/drizzle"
import { runTask } from "../run-task"
import * as service from "../service"

runTask("import-starter-vocabulary", async ({ db }) => {
  logger.info("import-starter-vocabulary started", { includeDrafts: env.STARTER_VOCABULARY_INCLUDE_DRAFTS })

  const result = await service.vocabulary.importStarterVocabulary(
    { entries: loadStarterVocabularyCatalog().entries, includeDrafts: env.STARTER_VOCABULARY_INCLUDE_DRAFTS, now: new Date() },
    { starterVocabularyRepository: new DrizzleStarterVocabularyRepository(db) },
  )
  logger.info("import-starter-vocabulary completed", result)
})

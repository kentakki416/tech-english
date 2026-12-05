import { err, notFoundError, ok, Result } from "@repo/errors"
import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

import type { GrammarContentRepository } from "../repository"

type GrammarContentRepo = { grammarContentRepository: GrammarContentRepository }

export const getGrammarCatalog = async (repo: GrammarContentRepo): Promise<Result<GrammarCatalog>> =>
  ok(await repo.grammarContentRepository.getCatalog())

export const getGrammarSection = async (sectionKey: string, repo: GrammarContentRepo): Promise<Result<GrammarCatalogSection>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  return ok(section)
}

export const getGrammarTest = async (chapterKey: string, repo: GrammarContentRepo): Promise<Result<GrammarCatalogTest>> => {
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))
  return ok(test)
}

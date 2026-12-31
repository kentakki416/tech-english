import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/domain"
import { err, notFoundError, ok, Result } from "@repo/errors"

import type { GrammarContentRepository } from "../repository"

/**
 * 文法の教材の全体（部・章・節・テスト）を、見えない章を除いて返す
 */
export const getGrammarCatalog = async (repo: { grammarContentRepository: GrammarContentRepository }): Promise<Result<GrammarCatalog>> =>
  ok(await repo.grammarContentRepository.getCatalog())

/**
 * 文法の節の中身を返す。節が無いか見えない章の節なら 404
 */
export const getGrammarSection = async (
  sectionKey: string,
  repo: { grammarContentRepository: GrammarContentRepository },
): Promise<Result<GrammarCatalogSection>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  return ok(section)
}

/**
 * 章の文法のテストの中身を返す。テストが無いか見えない章のテストなら 404
 */
export const getGrammarTest = async (
  chapterKey: string,
  repo: { grammarContentRepository: GrammarContentRepository },
): Promise<Result<GrammarCatalogTest>> => {
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))
  return ok(test)
}

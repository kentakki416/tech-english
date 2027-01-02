import { filterVisibleStarterVocabulary, type StarterVocabularyCatalogEntry } from "@repo/domain"

import type { StarterVocabularyReplaceResult, StarterVocabularyRepository } from "../../repository"

export type ImportStarterVocabularyResult = StarterVocabularyReplaceResult & {
  importedCount: number
  /**
   * 下書きのため取り込まなかった語の数
   */
  skippedDraftCount: number
}

/**
 * 最初の束の教材の語のうち出してよいもの（includeDrafts なら下書きも）を、教材の並びを出す順（position）にして
 * starter_vocabulary_entries テーブルにそろえる。教材に無い・出さない語の行は消す
 */
export const importStarterVocabulary = async (
  input: { entries: readonly StarterVocabularyCatalogEntry[]; includeDrafts: boolean; now: Date },
  repo: { starterVocabularyRepository: Pick<StarterVocabularyRepository, "replaceAll"> },
): Promise<ImportStarterVocabularyResult> => {
  const visibleEntries = filterVisibleStarterVocabulary(input.entries, { includeDrafts: input.includeDrafts })
  const result = await repo.starterVocabularyRepository.replaceAll(
    visibleEntries.map(({ status, ...entry }, position) => ({ ...entry, position })),
    input.now,
  )
  return { ...result, importedCount: visibleEntries.length, skippedDraftCount: input.entries.length - visibleEntries.length }
}

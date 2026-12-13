import { type DictionaryEntry, generateLookupCandidates, pickFirstEntry, shortenDictionaryMeaning } from "@repo/domain"
import { err, notFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import type { DictionaryRepository } from "../repository"

export type DictionaryLookupView = DictionaryEntry & { shortMeaningJa: string }

/**
 * 単語を辞書で引き、語形を戻した候補（generateLookupCandidates）の順で最初に辞書にあった項目を、短い意味と合わせて返す。どの候補も辞書に無ければ 404
 */
export const lookupWord = async (
  input: { word: string },
  repo: { dictionaryRepository: DictionaryRepository },
): Promise<Result<DictionaryLookupView>> => {
  const candidates = generateLookupCandidates(input.word)
  const entries = await repo.dictionaryRepository.findByHeadwords(candidates)
  const entry = pickFirstEntry(candidates, entries)
  if (!entry) {
    logger.debug("DictionaryService: Word not found", { candidates, word: input.word })
    return err(notFoundError("Word not found in the dictionary"))
  }
  return ok({ ...entry, shortMeaningJa: shortenDictionaryMeaning(entry.meaningJa) })
}

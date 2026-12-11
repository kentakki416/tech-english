import { type DictionaryEntry, generateLookupCandidates, pickFirstEntry } from "@repo/domain"
import { err, createNotFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import type { DictionaryRepository } from "../repository"

/**
 * 単語を辞書で引き、語形を戻した候補（generateLookupCandidates）の順で最初に辞書にあった項目を返す。どの候補も辞書に無ければ 404
 */
export const lookupWord = async (
  input: { word: string },
  repo: { dictionaryRepository: DictionaryRepository },
): Promise<Result<DictionaryEntry>> => {
  const candidates = generateLookupCandidates(input.word)
  const entries = await repo.dictionaryRepository.findByHeadwords(candidates)
  const entry = pickFirstEntry(candidates, entries)
  if (!entry) {
    logger.debug("DictionaryService: Word not found", { candidates, word: input.word })
    return err(createNotFoundError("Word not found in the dictionary"))
  }
  return ok(entry)
}

import { normalizePassageTitle, type PassageChunk, SUPERSEDED_PASSAGE_REJECT_REASON } from "@repo/domain"
import { logger } from "@repo/logger"

import type { PassageRepository } from "../../repository"

/**
 * 文書の未生成（collected）の本文候補を、新しく切り分けた塊で置き換え、挿入した件数を返す。
 *
 * 1. 同じ見出しの本文候補が生成中か生成した（下書き・公開済み・生成した後に却下した）塊は挿入しない
 * 2. 残りの塊を挿入する（同じ content_hash の行は飛ばす）
 * 3. その文書の collected のうち、残した塊に無いもの（前の切り分け・同じ見出しの下書きがある節）を却下する
 */
export const replacePassageCandidates = async (
  input: {
    candidates: PassageChunk[]
    documentId: number
    now: Date
    sourceCommitSha: string | null
    sourceId: number
    sourcePath: string
  },
  repo: { passageRepository: PassageRepository },
): Promise<number> => {
  const generatedTitles = await repo.passageRepository.findGeneratedOrGeneratingTitles(input.documentId)
  const normalizedGeneratedTitles = new Set(generatedTitles.map(normalizePassageTitle))
  /**
   * 同じ節の問題を二重に作らず、題材に向かないと判断した節をもう一度生成に回さないため
   */
  const candidatesToInsert = input.candidates.filter((candidate) => !normalizedGeneratedTitles.has(normalizePassageTitle(candidate.title)))
  const createdPassageCount = await repo.passageRepository.insertIgnoringDuplicates(
    candidatesToInsert.map((candidate) => ({
      blocks: candidate.blocks,
      contentHash: candidate.contentHash,
      sourceCommitSha: input.sourceCommitSha,
      sourceDocumentId: input.documentId,
      sourcePath: input.sourcePath,
      sourceRetrievedAt: input.now,
      title: candidate.title,
      wordCount: candidate.wordCount,
    })),
  )
  /**
   * 挿入と同じトランザクションにしない。挿入も却下も何度行っても結果が同じなので、間で落ちてもやり直せばそろう
   */
  const rejectedCount = await repo.passageRepository.rejectCollected({
    keepContentHashes: candidatesToInsert.map((candidate) => candidate.contentHash),
    reason: SUPERSEDED_PASSAGE_REJECT_REASON,
    sourceDocumentIds: [input.documentId],
  })
  if (rejectedCount > 0) {
    logger.info("superseded collected passages were rejected", {
      documentId: input.documentId,
      rejectedCount,
      sourceId: input.sourceId,
    })
  }
  return createdPassageCount
}

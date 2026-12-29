import type { GitHubRepositorySource, SourceDocument } from "@repo/domain"
import { convertErrorToMessage } from "@repo/errors"
import { logger } from "@repo/logger"
import { type ExtractedDocument, EXTRACTION_VERSION, isTargetPath } from "@repo/passage-extractor"

import type { GitHubTreeEntry, IGitHubContentClient } from "../../client/github"
import type { PassageRepository, SourceDocumentRepository, SourceRepository } from "../../repository"

import { extractGitHubFile } from "./extract-github-file"
import { listGitHubTargetFiles } from "./list-github-target-files"
import { rejectOutOfTargetPassages } from "./reject-out-of-target-passages"
import { replacePassageCandidates } from "./replace-passage-candidates"
import type { SourceCollectionResult, SourceCollectionStatus } from "./types"

export type CollectGitHubSourceInput = {
  maxDocuments: number
  maxPassages: number
  minRateLimitRemaining: number
  now: Date
  source: GitHubRepositorySource
}

/**
 * 収集を打ち切るかを決める。取得した文書数か作った本文候補の数が上限に達していれば limit_reached、
 * GitHub の rate limit の残りが閾値を切っていれば rate_limited、続けるなら null を返す
 */
const findStopStatus = (
  progress: { createdPassageCount: number; fetchedDocumentCount: number },
  input: CollectGitHubSourceInput,
  deps: { githubContentClient: IGitHubContentClient },
): Exclude<SourceCollectionStatus, "completed" | "up_to_date"> | null => {
  /**
   * 上限は文書の単位で判定し、1 文書の本文候補は途中で切らない（切ると blob SHA が記録され、残りが二度と取り込まれないため）
   */
  if (progress.fetchedDocumentCount >= input.maxDocuments || progress.createdPassageCount >= input.maxPassages) {
    return "limit_reached"
  }
  const rateLimitRemaining = deps.githubContentClient.getRateLimitRemaining()
  if (rateLimitRemaining !== null && rateLimitRemaining < input.minRateLimitRemaining) return "rate_limited"
  return null
}

/**
 * GitHub のファイルの本文を抽出して本文候補に切り分ける。壊れた MDX など抽出が throw したら、warn のログを出して null を返す
 */
const extractFileSafely = (file: GitHubTreeEntry, content: string, sourceId: number): ExtractedDocument | null => {
  try {
    return extractGitHubFile(file.path, content)
  } catch (error) {
    logger.warn("failed to extract document", {
      error: convertErrorToMessage(error),
      path: file.path,
      sourceId,
    })
    return null
  }
}

/**
 * ファイルを取得して抽出し直すかを決める。文書の記録がまだ無い・blob SHA が変わった・抽出の版が古いときに true
 */
const shouldExtractFile = (file: GitHubTreeEntry, document: SourceDocument | undefined): boolean =>
  document === undefined || document.blobSha !== file.sha || document.extractionVersion !== EXTRACTION_VERSION

/**
 * 1 ファイルを取得して本文候補を保存し、文書の記録（source_documents）に blob SHA・抽出の版を書いて、作った本文候補の件数を返す。
 * 抽出に失敗したファイルも本文候補 0 件として版を記録する（ファイルか版が変わるまで再試行しない）
 */
const collectFile = async (
  input: { commitSha: string; file: GitHubTreeEntry; now: Date; source: GitHubRepositorySource },
  repo: { passageRepository: PassageRepository; sourceDocumentRepository: SourceDocumentRepository },
  deps: { githubContentClient: IGitHubContentClient },
): Promise<number> => {
  const { commitSha, file, now, source } = input
  const fileContent = await deps.githubContentClient.getFileContent(source.repository, file.path, commitSha)
  const extractedDocument = extractFileSafely(file, fileContent, source.id)
  const title = extractedDocument?.title ?? null
  const document = await repo.sourceDocumentRepository.upsertByPath({ path: file.path, sourceId: source.id, title })
  const createdPassageCount = extractedDocument === null
    ? 0
    : await replacePassageCandidates({
      candidates: extractedDocument.candidates,
      documentId: document.id,
      now,
      sourceCommitSha: commitSha,
      sourceId: source.id,
      sourcePath: file.path,
    }, { passageRepository: repo.passageRepository })
  /**
   * 本文候補の保存の後に記録する。途中で落ちても blob SHA・版が古いままなので次回やり直され、
   * 挿入済みの本文候補は content_hash の unique で弾かれる（冪等）
   */
  await repo.sourceDocumentRepository.markFetched(document.id, {
    blobSha: file.sha,
    commitSha,
    contentHash: extractedDocument?.contentHash ?? null,
    extractionVersion: EXTRACTION_VERSION,
    fetchedAt: now,
    title,
  })
  return createdPassageCount
}

/**
 * GitHub リポジトリのソースを 1 つ収集する。
 *
 * 1. 最新コミットの SHA と抽出の版が前回（last_collected_commit_sha・last_collected_extraction_version）と同じなら up_to_date で終える
 * 2. コミットのツリーから対象のファイルを列挙し、列挙に無い文書（取得元から消えた・対象パスから外れた）の collected を却下する
 * 3. source_documents の blob SHA・抽出の版と比べて、新規・変更されたものと版が古いものだけ残す
 * 4. 上限・rate limit に掛かるまで、ファイルごとに本文を取得して本文候補を保存する
 * 5. 全件処理でき、ツリーも完全なら completed として commit SHA と抽出の版を記録する（それ以外は記録せず、次回に続きから処理する）
 *
 * 取得元から消えたファイルの source_documents と、下書き・公開済みの本文候補は残す（公開済みの問題は残す）
 */
export const collectGitHubSource = async (
  input: CollectGitHubSourceInput,
  repo: {
    passageRepository: PassageRepository
    sourceDocumentRepository: SourceDocumentRepository
    sourceRepository: SourceRepository
  },
  deps: { githubContentClient: IGitHubContentClient },
): Promise<SourceCollectionResult> => {
  const { now, source } = input
  const commitSha = await deps.githubContentClient.getLatestCommitSha(source.repository, source.branch)
  if (commitSha === source.lastCollectedCommitSha && source.lastCollectedExtractionVersion === EXTRACTION_VERSION) {
    await repo.sourceRepository.markCollected(source.id, { lastCollectedAt: now })
    return { createdPassageCount: 0, fetchedDocumentCount: 0, status: "up_to_date" }
  }

  const { files, isComplete } = await listGitHubTargetFiles({ commitSha, source }, deps)
  const listedPaths = new Set(files.map((file) => file.path))
  /**
   * ツリーが切り詰められていたら、列挙できなかっただけのファイルを消えたとみなさないよう、対象パスから外れた文書だけを却下する
   */
  await rejectOutOfTargetPassages({
    isOutOfTarget: (document) => !listedPaths.has(document.path) && (isComplete || !isTargetPath(document.path, source)),
    sourceId: source.id,
  }, { passageRepository: repo.passageRepository, sourceDocumentRepository: repo.sourceDocumentRepository })
  const documents = await repo.sourceDocumentRepository.findBySourceId(source.id)
  const documentByPath = new Map(documents.map((document) => [document.path, document]))
  const changedFiles = files.filter((file) => shouldExtractFile(file, documentByPath.get(file.path)))
  logger.info("GitHub source files listed", {
    changedFileCount: changedFiles.length,
    commitSha,
    extractionVersion: EXTRACTION_VERSION,
    isComplete,
    sourceId: source.id,
    targetFileCount: files.length,
  })

  const progress = { createdPassageCount: 0, fetchedDocumentCount: 0 }
  let stopStatus: SourceCollectionStatus | null = null
  for (const file of changedFiles) {
    stopStatus = findStopStatus(progress, input, deps)
    if (stopStatus !== null) break
    progress.createdPassageCount += await collectFile(
      { commitSha, file, now, source },
      { passageRepository: repo.passageRepository, sourceDocumentRepository: repo.sourceDocumentRepository },
      deps,
    )
    progress.fetchedDocumentCount += 1
  }

  /**
   * ツリーが切り詰められていた場合は、列挙できなかったファイルが残っているので打ち切りと同じに扱う
   */
  const status = stopStatus ?? (isComplete ? "completed" : "limit_reached")
  const isRecorded = await repo.sourceRepository.markCollected(
    source.id,
    status === "completed"
      ? {
        lastCollectedAt: now,
        lastCollectedCommit: {
          expectedSha: source.lastCollectedCommitSha,
          extractionVersion: EXTRACTION_VERSION,
          nextSha: commitSha,
        },
      }
      : { lastCollectedAt: now },
  )
  if (status === "completed" && !isRecorded) {
    logger.warn("last_collected_commit_sha was changed during the collection; the commit SHA is not recorded", {
      commitSha,
      expectedCommitSha: source.lastCollectedCommitSha,
      sourceId: source.id,
    })
  }
  return { ...progress, status }
}

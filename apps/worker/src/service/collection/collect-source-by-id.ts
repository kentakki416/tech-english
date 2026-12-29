import { checkSourceCollectability, type GitHubRepositorySource } from "@repo/domain"

import type { IGitHubContentClient } from "../../client/github"
import type { PassageRepository, SourceDocumentRepository, SourceRepository } from "../../repository"

import { collectGitHubSource } from "./collect-github-source"
import { SourceNotCollectableError } from "./errors"
import type { SourceCollectionResult } from "./types"

export type CollectSourceByIdInput = {
  githubMinRateLimitRemaining: number
  maxDocuments: number
  maxPassages: number
  now: Date
  sourceId: number
}

/**
 * ソースを ID で読み、収集できる GitHub リポジトリのソースなら返す。無い・無効・サイトのソースなら、理由つきの SourceNotCollectableError を throw する
 */
const findCollectableSource = async (
  sourceId: number,
  repo: { sourceRepository: SourceRepository },
): Promise<GitHubRepositorySource> => {
  const collectability = checkSourceCollectability(await repo.sourceRepository.findById(sourceId))
  if (!collectability.isCollectable) throw new SourceNotCollectableError(collectability.reason, sourceId)
  return collectability.source
}

/**
 * 1 ソースを収集する。収集できないソースは GitHub API を呼ばずに SourceNotCollectableError を throw する
 */
export const collectSourceById = async (
  input: CollectSourceByIdInput,
  repo: {
    passageRepository: PassageRepository
    sourceDocumentRepository: SourceDocumentRepository
    sourceRepository: SourceRepository
  },
  deps: { githubContentClient: IGitHubContentClient },
): Promise<SourceCollectionResult> => {
  const source = await findCollectableSource(input.sourceId, { sourceRepository: repo.sourceRepository })
  return collectGitHubSource(
    {
      maxDocuments: input.maxDocuments,
      maxPassages: input.maxPassages,
      minRateLimitRemaining: input.githubMinRateLimitRemaining,
      now: input.now,
      source,
    },
    repo,
    deps,
  )
}

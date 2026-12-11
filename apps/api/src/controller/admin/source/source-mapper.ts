import type {
  CreateSourceRequest,
  SourceCollectionRunResponse,
  SourceResponse,
  SuggestSourceResponse,
  UpdateSourceRequest,
} from "@repo/api-schema"
import type { SourceCollectionRun } from "@repo/domain"

import type { SourceCreateInput, SourceUpdateInput, SourceWithTags } from "../../../repository"
import type { SourceSuggestion } from "../../../service/source-service"
import { convertTagToResponse } from "../tag/tag-mapper"

/**
 * ソースの登録のリクエストを、取得方法（GitHub・サイト）ごとの登録の入力に詰め替える。サイトのソースは送られた値に依らず無効にする
 */
export const convertCreateSourceRequestToInput = (request: CreateSourceRequest): SourceCreateInput => {
  const base = {
    excludeGlobs: request.exclude_globs,
    includeGlobs: request.include_globs,
    kind: request.kind,
    licenseUrl: request.license_url,
    name: request.name,
    tagIds: request.tag_ids,
  }
  if (request.fetch_type === "github_repository") {
    return {
      ...base,
      branch: request.branch,
      fetchType: request.fetch_type,
      isEnabled: request.is_enabled,
      licenseSpdx: request.license_spdx,
      repository: request.repository,
    }
  }
  return {
    ...base,
    contentSelector: request.content_selector,
    excludeSelectors: request.exclude_selectors,
    fetchType: request.fetch_type,
    isEnabled: false,
    licenseSpdx: request.license_spdx,
    siteUrl: request.site_url,
  }
}

/**
 * ソースの更新のリクエストを、取得方法ごとの更新の入力に詰め替える。GitHub のソースはライセンスを入力に入れない
 */
export const convertUpdateSourceRequestToInput = (request: UpdateSourceRequest): SourceUpdateInput => {
  const base = {
    excludeGlobs: request.exclude_globs,
    includeGlobs: request.include_globs,
    name: request.name,
    tagIds: request.tag_ids,
  }
  if (request.fetch_type === "github_repository") {
    return {
      ...base,
      fetchType: request.fetch_type,
      isEnabled: request.is_enabled,
    }
  }
  return {
    ...base,
    contentSelector: request.content_selector,
    excludeSelectors: request.exclude_selectors,
    fetchType: request.fetch_type,
    licenseSpdx: request.license_spdx,
    licenseUrl: request.license_url,
  }
}

/**
 * ソース（タグを含む）を API のレスポンスの形にする。取得方法が GitHub ならリポジトリ・ブランチ・最後に収集したコミットを、サイトならサイトの URL と本文を選ぶセレクタを載せる
 */
export const convertSourceToResponse = (source: SourceWithTags): SourceResponse => {
  const base = {
    id: source.id,
    exclude_globs: source.excludeGlobs,
    include_globs: source.includeGlobs,
    is_enabled: source.isEnabled,
    kind: source.kind,
    last_collected_at: source.lastCollectedAt?.toISOString() ?? null,
    license_url: source.licenseUrl,
    name: source.name,
    tags: source.tags.map(convertTagToResponse),
    created_at: source.createdAt.toISOString(),
    updated_at: source.updatedAt.toISOString(),
  }
  if (source.fetchType === "github_repository") {
    return {
      ...base,
      branch: source.branch,
      fetch_type: source.fetchType,
      last_collected_commit_sha: source.lastCollectedCommitSha,
      license_spdx: source.licenseSpdx,
      repository: source.repository,
    }
  }
  return {
    ...base,
    content_selector: source.contentSelector,
    exclude_selectors: source.excludeSelectors,
    fetch_type: source.fetchType,
    license_spdx: source.licenseSpdx,
    site_url: source.siteUrl,
  }
}

/**
 * ソースの収集の実行の記録（状態・取得した文書の数・作った問題の数・エラー・始めた日時と終えた日時）を API のレスポンスの形にする
 */
export const convertSourceCollectionRunToResponse = (run: SourceCollectionRun): SourceCollectionRunResponse => ({
  id: run.id,
  created_passage_count: run.createdPassageCount,
  error: run.error,
  fetched_document_count: run.fetchedDocumentCount,
  finished_at: run.finishedAt?.toISOString() ?? null,
  started_at: run.startedAt?.toISOString() ?? null,
  status: run.status,
  created_at: run.createdAt.toISOString(),
})

/**
 * URL から作ったソースの登録の初期値を、取得方法ごとの API のレスポンスの形にする。GitHub なら default branch と検出したライセンスも載せる
 */
export const convertSourceSuggestionToResponse = (suggestion: SourceSuggestion): SuggestSourceResponse => {
  if (suggestion.fetchType === "website") {
    return {
      fetch_type: "website",
      include_globs: suggestion.includeGlobs,
      license_spdx: suggestion.licenseSpdx,
      license_url: suggestion.licenseUrl,
      site_url: suggestion.siteUrl,
    }
  }
  return {
    branch: suggestion.branch,
    default_branch: suggestion.defaultBranch,
    detected_license: {
      conflict_url: suggestion.detectedLicense.conflictUrl,
      is_allowed: suggestion.detectedLicense.isAllowed,
      is_verified: suggestion.detectedLicense.isVerified,
      license_spdx: suggestion.detectedLicense.licenseSpdx,
      license_url: suggestion.detectedLicense.licenseUrl,
    },
    exclude_globs: suggestion.excludeGlobs,
    fetch_type: "github_repository",
    include_globs: suggestion.includeGlobs,
    repository: suggestion.repository,
  }
}

import {
  checkSourceCollectability,
  type GitHubRepositorySource,
  isAllowedLicense,
  PASSAGE_STATUSES,
  type PassageStatus,
  PERSONAL_USE_LICENSE,
  type Source,
  type SourceCollectionRun,
  type SourceFetchType,
  type SourceNotCollectableReason,
  type SourceSuggestionErrorCode,
} from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"
import { buildCollectSourceJobId, type CollectSourceJobData, type JobQueue } from "@repo/queue"

import type { DetectedLicense, IGitHubRepositoryClient } from "../client/github-repository"
import { SOURCE_COLLECTION_RUN_TIMEOUT_MINUTES } from "../const"
import {
  UNSUPPORTED_DOCUMENT_REPOSITORIES,
  VERIFIED_DOCUMENT_REPOSITORIES,
  type VerifiedDocumentRepository,
} from "../const/document-repository"
import {
  buildDefaultExcludeGlobs,
  findDocumentsDirectory,
  findParentDirectory,
  isInsideDirectory,
  listDirectoryAndAncestors,
} from "../lib/source-document-path"
import { buildGitHubIncludeGlob, buildWebsiteIncludeGlob, parseSourceUrl, splitBranchAndPath } from "../lib/source-url"
import {
  PassageCountRow,
  SourceCollectionRunRepository,
  SourceCreateInput,
  SourceRepository,
  SourceUpdateInput,
  SourceWithTags,
  TagRepository,
} from "../repository"

type GitHubRepositoryUpdateInput = Extract<SourceUpdateInput, { fetchType: "github_repository" }>

const DUPLICATE_SOURCE_MESSAGE = "Source already registered"

const WEBSITE_SOURCE_UNAVAILABLE_MESSAGE = "Website sources are only available locally"

const TAG_NOT_FOUND_MESSAGE = "Tag not found"

const SOURCE_COLLECTION_RUNNING_MESSAGE = "Source collection is already running"

/**
 * failed にした記録の理由。admin がそのまま出すので日本語にする
 */
const SOURCE_COLLECTION_TIMED_OUT_ERROR = `${SOURCE_COLLECTION_RUN_TIMEOUT_MINUTES} 分を過ぎても終わらなかった`

const SOURCE_COLLECTION_ENQUEUE_FAILED_ERROR = "収集を始められなかった（Queue に積めなかった）"

/**
 * 存在しないタグの id の詳細の code（既存の details の code と同じく `{対象}_not_found` の snake_case）
 */
const TAG_NOT_FOUND_CODE = "tag_not_found"

/**
 * サイトのソースはローカル（NODE_ENV !== "production"）でだけ受け付ける。
 * env を service で読まず index.ts が値を渡す（テストで切り替えるため）
 */
export type SourceWritePolicy = {
  isWebsiteSourceAllowed: boolean
}

/**
 * サイトのソースの登録の入力を、無効（isEnabled: false）にして返す。GitHub のソースの入力はそのまま返す
 */
const disableWebsiteSource = (input: SourceCreateInput): SourceCreateInput =>
  input.fetchType === "website" ? { ...input, isEnabled: false } : input

export type PassageCounts = Record<PassageStatus, number>

/**
 * ソース・状態ごとの問題の数の行から、そのソースの状態ごとの問題の数を作る。行の無い状態は 0 にする
 */
const buildPassageCounts = (passageCountRows: PassageCountRow[], sourceId: number): PassageCounts => {
  const passageCounts = Object.fromEntries(PASSAGE_STATUSES.map((status) => [status, 0])) as PassageCounts
  for (const row of passageCountRows) {
    if (row.sourceId === sourceId) passageCounts[row.status] += row.count
  }
  return passageCounts
}

/**
 * 登録しようとしている取得元（GitHub はリポジトリ、サイトはサイトの URL）と同じソースを返す。無ければ null
 */
const findDuplicateSource = async (
  input: SourceCreateInput,
  repo: { sourceRepository: SourceRepository },
): Promise<Source | null> =>
  input.fetchType === "github_repository"
    ? repo.sourceRepository.findByRepository(input.repository)
    : repo.sourceRepository.findBySiteUrl(input.siteUrl)

/**
 * 存在しないタグを指定されたときの 400 のエラーを、details にタグの欄（path: ["tag_ids"]）の誤りとして載せて作る
 */
const buildTagNotFoundError = (message: string) =>
  badRequestError(TAG_NOT_FOUND_MESSAGE, [{ code: TAG_NOT_FOUND_CODE, message, path: ["tag_ids"] }])

/**
 * 渡したタグの id のうち、存在しないものを渡した順で返す
 */
const findMissingTagIds = async (
  tagIds: number[],
  repo: { tagRepository: Pick<TagRepository, "findByIds"> },
): Promise<number[]> => {
  if (tagIds.length === 0) return []
  /**
   * admin のフォームは登録済みのタグしか出さないが、送信までの間にタグの画面で消されることがある
   */
  const existingIds = new Set((await repo.tagRepository.findByIds(tagIds)).map((tag) => tag.id))
  return tagIds.filter((tagId) => !existingIds.has(tagId))
}

/**
 * 2 つの文字列の並びが、同じ順に同じ値を持つか
 */
const isSameStringList = (left: string[], right: string[]): boolean =>
  left.length === right.length && left.every((value, index) => value === right[index])

/**
 * GitHub のソースの収集の範囲（対象パスと除外パスの glob）が、更新の入力で変わるか
 */
const hasCollectionScopeChanged = (existing: GitHubRepositorySource, input: GitHubRepositoryUpdateInput): boolean =>
  !isSameStringList(existing.includeGlobs, input.includeGlobs)
  || !isSameStringList(existing.excludeGlobs, input.excludeGlobs)

/**
 * SOURCE_COLLECTION_RUN_TIMEOUT_MINUTES 分を過ぎても収集中のままの収集の記録を failed にし、failed にした記録があれば warn に残す。
 * sourceId を渡すとそのソースの記録だけ、省くとすべてのソースの記録が対象
 */
const failTimedOutCollectionRuns = async (
  input: { now: Date; sourceId?: number },
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository },
): Promise<void> => {
  /**
   * worker が止まって記録が収集中のまま残っても、片付けてもう一度依頼できるようにする
   */
  const failedRunCount = await repo.sourceCollectionRunRepository.failTimedOut({
    error: SOURCE_COLLECTION_TIMED_OUT_ERROR,
    now: input.now,
    sourceId: input.sourceId,
    staleBefore: new Date(input.now.getTime() - SOURCE_COLLECTION_RUN_TIMEOUT_MINUTES * 60_000),
  })
  if (failedRunCount > 0) logger.warn("SourceService: Timed out source collection runs were failed", { count: failedRunCount, sourceId: input.sourceId })
}

/**
 * ソースの一覧を、ソースごとの最新の収集の記録と状態ごとの問題の数と一緒に返す。先に時間切れの収集の記録を failed にする
 */
export const getSources = async (
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository; sourceRepository: SourceRepository },
  deps: { now: Date },
): Promise<Result<{ latestCollectionRun: SourceCollectionRun | null; passageCounts: PassageCounts; source: SourceWithTags }[]>> => {
  await failTimedOutCollectionRuns(
    { now: deps.now },
    { sourceCollectionRunRepository: repo.sourceCollectionRunRepository },
  )
  /**
   * 詳細と同じ理由で、すべて primary から読む（一覧も収集中は読み直し、終わると読み直さないので、遅れた件数が残らないように）
   */
  const [sources, passageCountRows, latestCollectionRuns] = await Promise.all([
    repo.sourceRepository.findAll({ fromPrimary: true }),
    repo.sourceRepository.countPassagesBySource(undefined, { fromPrimary: true }),
    repo.sourceCollectionRunRepository.findLatestPerSource({ fromPrimary: true }),
  ])
  const latestCollectionRunBySourceId = new Map(latestCollectionRuns.map((run) => [run.sourceId, run]))
  return ok(sources.map((source) => ({
    latestCollectionRun: latestCollectionRunBySourceId.get(source.id) ?? null,
    passageCounts: buildPassageCounts(passageCountRows, source.id),
    source,
  })))
}

/**
 * ソースの詳細を、最新の収集の記録と状態ごとの問題の数と一緒に返す。ソースが無ければ 404。
 * ソースがあれば、先にそのソースの時間切れの収集の記録を failed にする
 */
export const getSourceById = async (
  id: number,
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository; sourceRepository: SourceRepository },
  deps: { now: Date },
): Promise<Result<{ latestCollectionRun: SourceCollectionRun | null; passageCounts: PassageCounts; source: SourceWithTags }>> => {
  /**
   * 詳細は admin しか呼ばず数が少ないので、すべて primary から読む。収集中の読み直しで、記録（完了）と件数・最終収集が
   * read replica の遅れで食い違わないようにするため（片付けの UPDATE の直後と、依頼の直後の読み直しも同じ）
   */
  const source = await repo.sourceRepository.findById(id, { fromPrimary: true })
  if (!source) {
    logger.debug("SourceService: Source not found", { id })
    return err(notFoundError("Source not found"))
  }
  await failTimedOutCollectionRuns(
    { now: deps.now, sourceId: id },
    { sourceCollectionRunRepository: repo.sourceCollectionRunRepository },
  )
  const [passageCountRows, latestCollectionRun] = await Promise.all([
    repo.sourceRepository.countPassagesBySource(id, { fromPrimary: true }),
    repo.sourceCollectionRunRepository.findLatestBySourceId(id, { fromPrimary: true }),
  ])
  return ok({ latestCollectionRun, passageCounts: buildPassageCounts(passageCountRows, id), source })
}

/**
 * ソースを登録し、タグ付きで返す。サイトのソースは無効にして保存する。
 * サイトのソースを受け付けない設定でサイトのソースを送られた・存在しないタグを指定されたら 400、同じ取得元が登録済みなら 409
 */
export const createSource = async (
  input: SourceCreateInput,
  repo: { sourceRepository: SourceRepository; tagRepository: Pick<TagRepository, "findByIds"> },
  deps: { sourceWritePolicy: SourceWritePolicy },
): Promise<Result<SourceWithTags>> => {
  if (input.fetchType === "website" && !deps.sourceWritePolicy.isWebsiteSourceAllowed) {
    logger.debug("SourceService: Website source is not available", { fetchType: input.fetchType })
    return err(badRequestError(WEBSITE_SOURCE_UNAVAILABLE_MESSAGE))
  }
  /**
   * 入力の誤りなので、重複（409）より先に確かめる
   */
  const missingTagIds = await findMissingTagIds(input.tagIds, { tagRepository: repo.tagRepository })
  if (missingTagIds.length > 0) {
    logger.debug("SourceService: Tag not found", { missingTagIds })
    return err(buildTagNotFoundError(`Tag not found: id=${missingTagIds.join(", ")}`))
  }
  if (await findDuplicateSource(input, { sourceRepository: repo.sourceRepository })) {
    logger.debug("SourceService: Source already registered", { fetchType: input.fetchType })
    return err(conflictError(DUPLICATE_SOURCE_MESSAGE))
  }
  const createResult = await repo.sourceRepository.create(disableWebsiteSource(input))
  /**
   * 事前の検査の後に同じ取得元が登録された（同時のリクエスト）。unique 制約で弾かれたので 409 にする
   */
  if (createResult.kind === "duplicate") {
    logger.debug("SourceService: Source registered concurrently", { fetchType: input.fetchType })
    return err(conflictError(DUPLICATE_SOURCE_MESSAGE))
  }
  /**
   * 事前の確認の後にタグが消された（同時のリクエスト）。外部キーで弾かれたので、存在しないタグと同じ 400 にする
   */
  if (createResult.kind === "missing_tags") {
    logger.debug("SourceService: Tag deleted during the request", { fetchType: input.fetchType })
    return err(buildTagNotFoundError("Tag was deleted during the request"))
  }
  logger.info("SourceService: Source created", { fetchType: createResult.source.fetchType, id: createResult.source.id })
  return ok(createResult.source)
}

/**
 * ソースの、編集で変えられる項目を更新し、タグ付きで返す。GitHub のソースの収集の範囲が変わったら、最後に収集したコミットを空に戻す。
 * ソースが無ければ 404。取得の種別を変えようとした・サイトのソースを受け付けない設定でサイトのソースを送られた・存在しないタグを指定されたら 400
 */
export const updateSource = async (
  id: number,
  input: SourceUpdateInput,
  repo: { sourceRepository: SourceRepository; tagRepository: Pick<TagRepository, "findByIds"> },
  deps: { sourceWritePolicy: SourceWritePolicy },
): Promise<Result<SourceWithTags>> => {
  if (input.fetchType === "website" && !deps.sourceWritePolicy.isWebsiteSourceAllowed) {
    logger.debug("SourceService: Website source is not available", { id })
    return err(badRequestError(WEBSITE_SOURCE_UNAVAILABLE_MESSAGE))
  }
  const existingSource = await repo.sourceRepository.findById(id)
  if (!existingSource) {
    logger.debug("SourceService: Source not found for update", { id })
    return err(notFoundError("Source not found"))
  }
  if (existingSource.fetchType !== input.fetchType) return err(badRequestError("fetch_type cannot be changed"))

  const missingTagIds = await findMissingTagIds(input.tagIds, { tagRepository: repo.tagRepository })
  if (missingTagIds.length > 0) {
    logger.debug("SourceService: Tag not found for update", { id, missingTagIds })
    return err(buildTagNotFoundError(`Tag not found: id=${missingTagIds.join(", ")}`))
  }

  /**
   * 収集の範囲が変わったら last_collected_commit_sha を null に戻す。
   * 戻さないと、最新コミットが前回と同じ間は新しい対象パスが収集されない
   */
  const shouldResetCollectedCommit = existingSource.fetchType === "github_repository"
    && input.fetchType === "github_repository"
    && hasCollectionScopeChanged(existingSource, input)
  /**
   * 取得元は入力に含まない（編集では変えない）ので、登録と違って重複は確かめない
   */
  const updateResult = await repo.sourceRepository.update(id, input, { shouldResetCollectedCommit })
  if (updateResult.kind === "missing_tags") {
    logger.debug("SourceService: Tag deleted during the request", { id })
    return err(buildTagNotFoundError("Tag was deleted during the request"))
  }
  logger.info("SourceService: Source updated", { id, shouldResetCollectedCommit })
  return ok(updateResult.source)
}

/**
 * リポジトリのライセンス（GitHub の検出か確認済みの一覧の値）と、それが許可リストにあるか
 */
type RepositoryLicense = {
  /**
   * 対象パスかその親にある、トップと内容の違うライセンスのファイルの URL
   */
  conflictUrl: string | null
  isAllowed: boolean
  isVerified: boolean
  licenseSpdx: string | null
  licenseUrl: string | null
}

/**
 * URL からのソースの登録の初期値
 */
export type SourceSuggestion =
  | {
    branch: string
    defaultBranch: string
    detectedLicense: RepositoryLicense
    excludeGlobs: string[]
    fetchType: "github_repository"
    includeGlobs: string[]
    repository: string
  }
  | {
    fetchType: "website"
    includeGlobs: string[]
    licenseSpdx: typeof PERSONAL_USE_LICENSE
    licenseUrl: string
    siteUrl: string
  }

const SOURCE_SUGGESTION_ERROR_MESSAGE = "Cannot suggest a source from the URL"

/**
 * 大文字だけを見る。`docs/license.md` のようなページ（製品のライセンスの説明）で止めないため
 */
const LICENSE_FILE_NAME_PATTERN = /^(LICENSE|LICENCE|COPYING)([-._].*)?$/

/**
 * URL から登録の初期値を作れないときの 400 のエラーを、理由の code を details に載せて作る
 */
const buildSourceSuggestionError = (code: SourceSuggestionErrorCode) =>
  badRequestError(SOURCE_SUGGESTION_ERROR_MESSAGE, [{ code, message: code, path: ["url"] }])

/**
 * GitHub が検出したライセンスから、登録の初期値のライセンス（確認済みの一覧の値ではない）を作る。許可リストにあるかも求める
 */
const buildRepositoryLicense = (detectedLicense: DetectedLicense | null, conflictUrl: string | null): RepositoryLicense => {
  const licenseSpdx = detectedLicense?.licenseSpdx ?? null
  return {
    conflictUrl,
    isAllowed: licenseSpdx !== null && isAllowedLicense(licenseSpdx),
    isVerified: false,
    licenseSpdx,
    licenseUrl: detectedLicense?.licenseUrl ?? null,
  }
}

/**
 * サイトの URL から、サイトのソースの登録の初期値（対象パスの glob・個人の学習用のライセンス）を作る。
 * サイトのソースを受け付けない設定なら・GitHub の URL なら 400
 */
const suggestWebsiteSource = (url: string, policy: SourceWritePolicy): Result<SourceSuggestion> => {
  if (!policy.isWebsiteSourceAllowed) {
    logger.debug("SourceService: Website source is not available")
    return err(buildSourceSuggestionError("website_unavailable"))
  }
  const sourceUrl = parseSourceUrl(url)
  if (sourceUrl?.fetchType !== "website") {
    logger.debug("SourceService: GitHub URL is given for a website source")
    return err(buildSourceSuggestionError("github_url"))
  }
  return ok({
    fetchType: "website",
    includeGlobs: [buildWebsiteIncludeGlob(sourceUrl.path)],
    /**
     * サイトのライセンスは自動で判定できないので、ローカルの用途（個人の学習用）にそろえる
     */
    licenseSpdx: PERSONAL_USE_LICENSE,
    licenseUrl: sourceUrl.siteUrl,
    siteUrl: sourceUrl.siteUrl,
  })
}

/**
 * 対象のディレクトリとその親で、トップのライセンス（licenseSha）と内容の違うライセンスのファイルを浅いディレクトリから探し、
 * 最初に見つけたファイルの URL を返す。無ければ null
 */
const findConflictingLicenseUrl = async (
  input: { branch: string; directory: string; licenseSha: string; repository: string },
  deps: { githubRepositoryClient: IGitHubRepositoryClient },
): Promise<string | null> => {
  /**
   * トップの検出はサブディレクトリのライセンスを見ないので、探さないと、
   * ドキュメントだけ別のライセンスのリポジトリ（ClickHouse の docs/LICENSE）をトップのライセンスで登録してしまう
   */
  for (const directory of listDirectoryAndAncestors(input.directory)) {
    const directoryFiles = await deps.githubRepositoryClient.listDirectoryFiles(input.repository, input.branch, directory)
    const conflictingLicenseFile = directoryFiles.find((file) => LICENSE_FILE_NAME_PATTERN.test(file.name) && file.sha !== input.licenseSha)
    if (conflictingLicenseFile) return conflictingLicenseFile.htmlUrl
  }
  return null
}

/**
 * 確認済みの一覧にあるリポジトリのライセンスを、登録の初期値のライセンスにして返す。
 * 一覧にライセンスが無い、または対象が default branch のドキュメントのディレクトリの中でなければ null
 */
const findVerifiedLicense = (
  input: { branch: string; defaultBranch: string; repository: string; targetPath: string },
  verifiedRepository: VerifiedDocumentRepository | undefined,
): RepositoryLicense | null => {
  /**
   * default branch のドキュメントの中だけに使う。ほかの場所の文章は確かめていないため
   */
  if (!verifiedRepository?.license || input.branch !== input.defaultBranch || !isInsideDirectory(input.targetPath, verifiedRepository.documentsPath)) return null
  return {
    conflictUrl: null,
    isAllowed: isAllowedLicense(verifiedRepository.license.spdx),
    isVerified: true,
    licenseSpdx: verifiedRepository.license.spdx,
    licenseUrl: `https://github.com/${input.repository}/blob/${input.branch}/${verifiedRepository.license.path}`,
  }
}

/**
 * GitHub の URL から、GitHub のソースの登録の初期値（ブランチ・対象パスと除外パスの glob・ライセンス）を作る。
 * URL に対象パスが無ければ、ドキュメントのディレクトリを確認済みの一覧か推定で決める。
 * リポジトリの URL でない・リポジトリが無い・対応していないリポジトリなら 400
 */
const suggestGitHubRepositorySource = async (
  url: string,
  deps: { githubRepositoryClient: IGitHubRepositoryClient },
): Promise<Result<SourceSuggestion>> => {
  const sourceUrl = parseSourceUrl(url)
  if (sourceUrl?.fetchType !== "github_repository") {
    logger.debug("SourceService: URL is not a GitHub repository URL")
    return err(buildSourceSuggestionError("not_repository_url"))
  }

  const githubRepository = await deps.githubRepositoryClient.findRepository(sourceUrl.repository)
  if (githubRepository === null) {
    logger.debug("SourceService: GitHub repository not found", { repository: sourceUrl.repository })
    return err(buildSourceSuggestionError("repository_not_found"))
  }

  const repository = githubRepository.fullName.toLowerCase()
  if (UNSUPPORTED_DOCUMENT_REPOSITORIES.includes(repository)) {
    logger.debug("SourceService: Repository is not supported", { repository })
    return err(buildSourceSuggestionError("unsupported_repository"))
  }

  const { defaultBranch } = githubRepository
  const { branch, path } = splitBranchAndPath(sourceUrl.refAndPath, defaultBranch)
  const verifiedRepository = VERIFIED_DOCUMENT_REPOSITORIES[repository]
  const targetPath = path !== ""
    ? path
    : verifiedRepository?.documentsPath ?? findDocumentsDirectory(await deps.githubRepositoryClient.listMarkdownPaths(repository, branch))
  /**
   * パスの無い blob の URL はトップと同じに扱う（推定したディレクトリをファイルにしない）
   */
  const isFile = sourceUrl.target === "file" && path !== ""
  const verifiedLicense = findVerifiedLicense({ branch, defaultBranch, repository, targetPath }, verifiedRepository)
  /**
   * 見つからなくても default branch のライセンスは見ない。無いブランチや、確かめていないブランチの文章を登録できてしまい、登録の後は直せないため
   */
  const detectedLicense = verifiedLicense ? null : await deps.githubRepositoryClient.detectLicense(repository, branch)
  const conflictUrl = detectedLicense
    ? await findConflictingLicenseUrl(
      { branch, directory: isFile ? findParentDirectory(targetPath) : targetPath, licenseSha: detectedLicense.sha, repository },
      deps,
    )
    : null
  return ok({
    branch,
    defaultBranch,
    detectedLicense: verifiedLicense ?? buildRepositoryLicense(detectedLicense, conflictUrl),
    excludeGlobs: isFile ? [] : [
      ...buildDefaultExcludeGlobs(targetPath, { hasReadmePages: verifiedRepository?.hasReadmePages ?? false }),
      ...(verifiedRepository?.extraExcludeGlobs ?? []),
    ],
    fetchType: "github_repository",
    includeGlobs: [buildGitHubIncludeGlob(isFile ? "file" : "directory", targetPath)],
    repository,
  })
}

/**
 * URL から、ソースの登録のフォームの初期値を作る（取得の種別で GitHub とサイトを分ける）。
 * 登録の検証はしないので、ライセンスは許可リストにあるかを返すだけで、許可リストに無くても拒否しない
 */
export const suggestSourceFromUrl = async (
  input: { fetchType: SourceFetchType; url: string },
  deps: { githubRepositoryClient: IGitHubRepositoryClient; sourceWritePolicy: SourceWritePolicy },
): Promise<Result<SourceSuggestion>> =>
  input.fetchType === "website"
    ? suggestWebsiteSource(input.url, deps.sourceWritePolicy)
    : suggestGitHubRepositorySource(input.url, { githubRepositoryClient: deps.githubRepositoryClient })

/**
 * ソースを、問題（状態を問わない）・挑戦の記録・文書も含めて削除する。先にそのソースの時間切れの収集の記録を failed にする。
 * ソースが無ければ 404、収集中なら 409。読み上げの音声の mp3 は消さない
 */
export const deleteSource = async (
  id: number,
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository; sourceRepository: SourceRepository },
  deps: { now: Date },
): Promise<Result<{ deleted: true }>> => {
  /**
   * 時間切れの収集の記録が残っていると削除できないままになるので、先に片付ける
   */
  await failTimedOutCollectionRuns(
    { now: deps.now, sourceId: id },
    { sourceCollectionRunRepository: repo.sourceCollectionRunRepository },
  )
  const deleteResult = await repo.sourceRepository.deleteWithContent(id)
  if (deleteResult.kind === "not_found") {
    logger.debug("SourceService: Source not found for deletion", { id })
    return err(notFoundError("Source not found"))
  }
  if (deleteResult.kind === "collecting") {
    logger.debug("SourceService: Source deletion was blocked by a running collection", { id })
    return err(conflictError("Source cannot be deleted while it is being collected"))
  }
  logger.info("SourceService: Source deleted", {
    id,
    deletedAttemptCount: deleteResult.deletedAttemptCount,
    deletedPassageCount: deleteResult.deletedPassageCount,
  })
  return ok({ deleted: true })
}

/**
 * 収集できない理由から、収集の依頼に返すエラーを作る。ソースが無ければ 404、サイトのソース・無効のソースなら 400
 */
const buildSourceNotCollectableError = (reason: SourceNotCollectableReason) => {
  if (reason === "not_found") return notFoundError("Source not found")
  if (reason === "website") return badRequestError("Website sources are not collected")
  return badRequestError("Disabled sources are not collected")
}

/**
 * ソースの収集を依頼する。収集の実行の記録を queued で作って collect-source の Queue に積み、作った記録を返す。
 * 先にそのソースの時間切れの収集の記録を failed にする。ソースが無ければ 404、サイトのソース・無効のソースなら 400、収集中なら 409。
 * Queue に積めなければ、作った記録を failed にしてから throw する
 */
export const requestSourceCollection = async (
  sourceId: number,
  repo: { sourceCollectionRunRepository: SourceCollectionRunRepository; sourceRepository: SourceRepository },
  deps: { collectSourceQueue: JobQueue<CollectSourceJobData>; now: Date },
): Promise<Result<SourceCollectionRun>> => {
  const collectability = checkSourceCollectability(await repo.sourceRepository.findById(sourceId))
  if (!collectability.isCollectable) {
    logger.debug("SourceService: Source is not collectable", { reason: collectability.reason, sourceId })
    return err(buildSourceNotCollectableError(collectability.reason))
  }

  await failTimedOutCollectionRuns(
    { now: deps.now, sourceId },
    { sourceCollectionRunRepository: repo.sourceCollectionRunRepository },
  )
  const createRunResult = await repo.sourceCollectionRunRepository.create(sourceId)
  if (createRunResult.kind === "active_exists") {
    logger.debug("SourceService: Source collection is already running", { sourceId })
    return err(conflictError(SOURCE_COLLECTION_RUNNING_MESSAGE))
  }

  /**
   * 積めなかった記録を queued のまま残すと、時間切れまで同じソースを依頼できなくなるので、failed にしてから throw し直す
   * （apps/api/CLAUDE.md の try/catch の許容の「後始末をしてから throw し直す」）
   */
  try {
    await deps.collectSourceQueue.enqueue({ runId: createRunResult.run.id }, { jobId: buildCollectSourceJobId(createRunResult.run.id) })
  } catch (error) {
    await repo.sourceCollectionRunRepository.markQueuedAsFailed({ error: SOURCE_COLLECTION_ENQUEUE_FAILED_ERROR, id: createRunResult.run.id })
    throw error
  }
  logger.info("SourceService: Source collection requested", { runId: createRunResult.run.id, sourceId })
  return ok(createRunResult.run)
}

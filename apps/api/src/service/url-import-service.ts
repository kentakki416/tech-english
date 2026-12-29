import {
  normalizePassageTitle,
  type PassageChunk,
  type PassageStatus,
  SUPERSEDED_PASSAGE_REJECT_REASON,
  type UrlImportChunkStatus,
  type UrlImportErrorCode,
  type WebsiteSource,
} from "@repo/domain"
import { badRequestError, convertErrorToMessage, err, ok, Result } from "@repo/errors"
import { logger } from "@repo/logger"

import type { FetchedPage, IPageFetcher } from "../client/page-fetcher"
import type {
  ImportPassage,
  SourceRepository,
  TransactionRunner,
  UrlImportPageCacheKey,
  UrlImportPageCacheRepository,
  UrlImportRepository,
} from "../repository"

/**
 * 塊ごとの「保存したときにどうなるか」
 */
export type UrlImportChunk = Pick<PassageChunk, "rejectReasons" | "title" | "wordCount"> & {
  /**
   * 最初の見出しでないブロックの先頭（EXCERPT_LENGTH 文字。超えたら切って「…」を付ける）
   */
  excerpt: string
  /**
   * 同じ内容（content_hash）の本文候補（状態を問わない）。admin はその本文候補へのリンクを出す
   */
  sameContentPassage: Pick<ImportPassage, "id" | "status"> | null
  status: UrlImportChunkStatus
}

export type UrlImportPreview = {
  chunks: UrlImportChunk[]
  page: Pick<FetchedPage, "normalizedUrl" | "path" | "title" | "wordCount">
  source: WebsiteSource
}

export type UrlImportResult = {
  createdCount: number
  /**
   * 今回生成を優先した collected（ページの塊の順）。isNew は今回作ったか
   */
  passages: { id: number; isNew: boolean; title: string }[]
  rejectedCount: number
  sourceDocumentId: number
  sourceId: number
}

const EXCERPT_LENGTH = 160

const URL_IMPORT_ERROR_MESSAGE = "URL could not be imported"

const GENERATED_OR_GENERATING_STATUSES: readonly PassageStatus[] = ["draft", "generating", "published"]

/**
 * URL の取り込みの失敗を、code と詳細を details[0] に入れた 400 のエラーにする。detail が無ければ code を詳細の message にする
 */
const buildUrlImportError = (code: UrlImportErrorCode, detail: string | null) =>
  badRequestError(URL_IMPORT_ERROR_MESSAGE, [{ code, message: detail ?? code, path: ["url"] }])

/**
 * URL のオリジン（scheme・host・port）を返す。URL として読めなければ null
 */
const findOrigin = (url: string): string | null => {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

/**
 * 生成中か、生成した（下書き・公開済み・生成した後に却下した）本文候補か。
 * cron の findGeneratedOrGeneratingTitles と同じ条件なので、変えるときは cron も直す
 */
const isGeneratedOrGenerating = (passage: ImportPassage): boolean =>
  GENERATED_OR_GENERATING_STATUSES.includes(passage.status) || (passage.status === "rejected" && passage.generatedAt !== null)

/**
 * 文書の本文候補のうち、生成中か生成した本文候補の見出しを、normalizePassageTitle で正規化して返す
 */
const findNormalizedGeneratedOrGeneratingTitles = (documentPassages: ImportPassage[]): Set<string> =>
  new Set(documentPassages.filter(isGeneratedOrGenerating).map((passage) => normalizePassageTitle(passage.title)))

/**
 * 塊の最初の見出しでないブロックから、先頭 EXCERPT_LENGTH 文字の抜粋を作る。超えたら切って「…」を付け、見出しでないブロックが無ければ空文字
 */
const buildExcerpt = (chunk: PassageChunk): string => {
  const text = chunk.blocks.find((block) => block.type !== "heading")?.text ?? ""
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH)}…` : text
}

/**
 * 塊を保存したときにどうなるか（候補にならない・生成した見出し・新規・既存の collected・重複）を決める。保存（importUrl）と同じ順で判定する。同じ見出しの問題がある塊は、同じ内容の collected があっても挿入も優先もしない（その collected が同じ文書のものなら、前の切り分けとして却下する）
 */
const classifyChunk = (
  chunk: PassageChunk,
  normalizedGeneratedOrGeneratingTitles: Set<string>,
  passagesByContentHash: Map<string, ImportPassage>,
): UrlImportChunkStatus => {
  if (chunk.rejectReasons.length > 0) return "not_candidate"
  if (normalizedGeneratedOrGeneratingTitles.has(normalizePassageTitle(chunk.title))) return "generated_section"
  const sameContentPassage = passagesByContentHash.get(chunk.contentHash)
  if (sameContentPassage === undefined) return "new"
  return sameContentPassage.status === "collected" ? "existing" : "duplicated"
}

/**
 * 塊と同じ内容（content_hash）の本文候補の ID と状態を返す。無ければ null
 */
const findSameContentPassage = (
  chunk: PassageChunk,
  passagesByContentHash: Map<string, ImportPassage>,
): Pick<ImportPassage, "id" | "status"> | null => {
  const passage = passagesByContentHash.get(chunk.contentHash)
  return passage === undefined ? null : { id: passage.id, status: passage.status }
}

/**
 * URL のオリジンのサイトのソース（無効のソースも含む）。site_url はオリジンに正規化して unique なので 1 つだけ当たる
 */
const findImportSource = async (
  url: string,
  repo: { sourceRepository: Pick<SourceRepository, "findAll"> },
): Promise<Result<WebsiteSource>> => {
  const origin = new URL(url).origin
  const sources = await repo.sourceRepository.findAll()
  const websiteSource = sources.find((source) => source.fetchType === "website" && source.siteUrl === origin)
  if (websiteSource?.fetchType === "website") return ok(websiteSource)
  const isGitHubSourceSite = sources.some((source) =>
    source.fetchType === "github_repository" && source.publicUrlTemplate !== null && findOrigin(source.publicUrlTemplate) === origin)
  return err(buildUrlImportError(isGitHubSourceSite ? "github_source" : "source_not_found", null))
}

/**
 * キャッシュの読み書きを待つ上限。Redis に繋がらないと ioredis は再接続を試すあいだ待ち続け、取得の期限と API Gateway の 29 秒を食うため
 */
const PAGE_CACHE_TIMEOUT_MS = 500

/**
 * キャッシュの読み書きの promise を PAGE_CACHE_TIMEOUT_MS まで待ち、終われば done と値を返す。
 * 上限までに終わらなければ timeout を返して先に進む（promise は止めずに走らせたままにする）
 */
const waitWithPageCacheTimeout = async <T>(promise: Promise<T>): Promise<{ kind: "done"; value: T } | { kind: "timeout" }> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<{ kind: "timeout" }>((resolve) => {
    timer = setTimeout(() => resolve({ kind: "timeout" }), PAGE_CACHE_TIMEOUT_MS)
  })
  try {
    return await Promise.race([promise.then((value) => ({ kind: "done" as const, value })), timeout])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * 取得・抽出したページをキャッシュから読む。無い・読めない・時間切れなら null を返し、読めない・時間切れは warn に残す
 */
const findCachedPage = async (
  key: UrlImportPageCacheKey,
  repo: { urlImportPageCacheRepository: UrlImportPageCacheRepository },
): Promise<FetchedPage | null> => {
  /**
   * キャッシュの読み書きの失敗・時間切れでは止めない（取得して進める）。キャッシュはサイトへのリクエストを減らすためだけのもの
   */
  try {
    const result = await waitWithPageCacheTimeout(repo.urlImportPageCacheRepository.find(key))
    if (result.kind === "done") return result.value
    logger.warn("url import page cache read timed out", { timeoutMs: PAGE_CACHE_TIMEOUT_MS })
    return null
  } catch (error) {
    logger.warn("url import page cache could not be read", { error: convertErrorToMessage(error) })
    return null
  }
}

/**
 * 取得・抽出したページをキャッシュに置く。書けない・時間切れなら warn に残して進み、throw しない
 */
const cachePage = async (
  key: UrlImportPageCacheKey,
  page: FetchedPage,
  repo: { urlImportPageCacheRepository: UrlImportPageCacheRepository },
): Promise<void> => {
  try {
    const result = await waitWithPageCacheTimeout(repo.urlImportPageCacheRepository.save(key, page))
    if (result.kind === "timeout") logger.warn("url import page cache write timed out", { timeoutMs: PAGE_CACHE_TIMEOUT_MS })
  } catch (error) {
    logger.warn("url import page cache could not be written", { error: convertErrorToMessage(error) })
  }
}

/**
 * ページのキャッシュのキーにする URL（オリジンとパス）を作る
 */
const buildPageCacheUrl = (url: string): string => {
  const parsed = new URL(url)
  /**
   * 取得のときの正規化と同じくクエリとフラグメントを除き、#... だけが違う同じページで取り直さない
   */
  return `${parsed.origin}${parsed.pathname}`
}

/**
 * URL のオリジンのサイトのソースを引き、そのページを取得・抽出してソースと一緒に返す。キャッシュにあればそれを使い、取得したらキャッシュに置く。
 * ソースが無い・取得に失敗したら 400
 */
const fetchImportPage = async (
  url: string,
  repo: { sourceRepository: Pick<SourceRepository, "findAll">; urlImportPageCacheRepository: UrlImportPageCacheRepository },
  deps: { now: Date; pageFetcher: IPageFetcher },
): Promise<Result<{ page: FetchedPage; source: WebsiteSource }>> => {
  const source = await findImportSource(url, { sourceRepository: repo.sourceRepository })
  if (!source.ok) return source
  /**
   * 確認と保存で同じページを取り直さないよう、取得・抽出したページはキャッシュに置いて使い回す
   * （Crawl-delay を守り、保存の内容を確認した内容とそろえるため。取得に失敗したときは置かない）
   */
  const cacheKey: UrlImportPageCacheKey = { sourceId: source.value.id, sourceUpdatedAt: source.value.updatedAt, url: buildPageCacheUrl(url) }
  const cachedPage = await findCachedPage(cacheKey, { urlImportPageCacheRepository: repo.urlImportPageCacheRepository })
  if (cachedPage !== null) return ok({ page: cachedPage, source: source.value })

  const fetched = await deps.pageFetcher.fetchAndExtractPage({ now: deps.now, source: source.value, url })
  if (fetched.kind === "failed") {
    /**
     * 失敗の多くは外部のサイトの状態で決まり、sendError のログには details が出ないので、調べるための値をここで残す
     */
    logger.info("url could not be imported", { code: fetched.code, detail: fetched.detail, sourceId: source.value.id, url })
    return err(buildUrlImportError(fetched.code, fetched.detail))
  }
  await cachePage(cacheKey, fetched.page, { urlImportPageCacheRepository: repo.urlImportPageCacheRepository })
  return ok({ page: fetched.page, source: source.value })
}

/**
 * URL のページを取得・抽出し、塊ごとに保存したときにどうなるか（状態・抜粋・同じ内容の本文候補）を返す。DB には書かない
 */
export const previewUrlImport = async (
  url: string,
  repo: {
    sourceRepository: Pick<SourceRepository, "findAll">
    urlImportPageCacheRepository: UrlImportPageCacheRepository
    urlImportRepository: UrlImportRepository
  },
  deps: { now: Date; pageFetcher: IPageFetcher },
): Promise<Result<UrlImportPreview>> => {
  const fetched = await fetchImportPage(
    url,
    { sourceRepository: repo.sourceRepository, urlImportPageCacheRepository: repo.urlImportPageCacheRepository },
    deps,
  )
  if (!fetched.ok) return fetched
  const { page, source } = fetched.value
  const [documentPassages, sameContentPassages] = await Promise.all([
    repo.urlImportRepository.findDocumentPassages({ path: page.path, sourceId: source.id }),
    repo.urlImportRepository.findPassagesByContentHashes(page.chunks.map((chunk) => chunk.contentHash)),
  ])
  const normalizedGeneratedOrGeneratingTitles = findNormalizedGeneratedOrGeneratingTitles(documentPassages)
  const passagesByContentHash = new Map(sameContentPassages.map((passage) => [passage.contentHash, passage]))
  return ok({
    chunks: page.chunks.map((chunk) => ({
      excerpt: buildExcerpt(chunk),
      rejectReasons: chunk.rejectReasons,
      sameContentPassage: findSameContentPassage(chunk, passagesByContentHash),
      status: classifyChunk(chunk, normalizedGeneratedOrGeneratingTitles, passagesByContentHash),
      title: chunk.title,
      wordCount: chunk.wordCount,
    })),
    page: { normalizedUrl: page.normalizedUrl, path: page.path, title: page.title, wordCount: page.wordCount },
    source,
  })
}

/**
 * URL のページを取得・抽出し、1 トランザクションで本文候補として保存する。
 *
 * 1. ページの文書を upsert する（取得の結果を記録する）
 * 2. その文書に同じ見出しの問題がある塊を除き、残りを生成を優先した collected で挿入する（同じ content_hash は飛ばす）
 * 3. 残した塊と同じ内容の collected（別の文書のものも）の生成を優先する
 * 4. その文書の collected のうち、残した塊に無いもの（前の切り分け）を却下する
 */
export const importUrl = async (
  url: string,
  repo: {
    sourceRepository: Pick<SourceRepository, "findAll">
    transactionRunner: TransactionRunner
    urlImportPageCacheRepository: UrlImportPageCacheRepository
    urlImportRepository: UrlImportRepository
  },
  deps: { now: Date; pageFetcher: IPageFetcher },
): Promise<Result<UrlImportResult>> => {
  const fetched = await fetchImportPage(
    url,
    { sourceRepository: repo.sourceRepository, urlImportPageCacheRepository: repo.urlImportPageCacheRepository },
    deps,
  )
  if (!fetched.ok) return fetched
  const { page, source } = fetched.value

  const saved = await repo.transactionRunner.run(async (tx) => {
    const document = await repo.urlImportRepository.upsertFetchedDocument({
      contentHash: page.contentHash,
      extractionVersion: page.extractionVersion,
      fetchedAt: deps.now,
      path: page.path,
      sourceId: source.id,
      title: page.title,
    }, tx)
    const documentPassages = await repo.urlImportRepository.findDocumentPassages({ path: page.path, sourceId: source.id }, tx)
    const normalizedGeneratedOrGeneratingTitles = findNormalizedGeneratedOrGeneratingTitles(documentPassages)
    const candidatesToInsert = page.chunks.filter((chunk) =>
      chunk.rejectReasons.length === 0 && !normalizedGeneratedOrGeneratingTitles.has(normalizePassageTitle(chunk.title)))
    const createdIds = await repo.urlImportRepository.insertCandidates(
      candidatesToInsert.map((chunk) => ({
        blocks: chunk.blocks,
        contentHash: chunk.contentHash,
        generationPrioritizedAt: deps.now,
        sourceDocumentId: document.id,
        sourcePath: page.path,
        sourceRetrievedAt: deps.now,
        title: chunk.title,
        wordCount: chunk.wordCount,
      })),
      tx,
    )
    const keepContentHashes = candidatesToInsert.map((chunk) => chunk.contentHash)
    const prioritized = await repo.urlImportRepository.prioritizeCollected({ contentHashes: keepContentHashes, now: deps.now }, tx)
    const rejectedCount = await repo.urlImportRepository.rejectCollected({
      keepContentHashes,
      reason: SUPERSEDED_PASSAGE_REJECT_REASON,
      sourceDocumentId: document.id,
    }, tx)
    return { createdIds, documentId: document.id, keepContentHashes, prioritized, rejectedCount }
  })

  const createdPassageIdSet = new Set(saved.createdIds)
  const passages = [...saved.prioritized]
    .sort((a, b) => saved.keepContentHashes.indexOf(a.contentHash) - saved.keepContentHashes.indexOf(b.contentHash))
    .map((passage) => ({ id: passage.id, isNew: createdPassageIdSet.has(passage.id), title: passage.title }))
  logger.info("url was imported", {
    createdCount: createdPassageIdSet.size,
    path: page.path,
    prioritizedCount: passages.length,
    rejectedCount: saved.rejectedCount,
    sourceId: source.id,
  })
  return ok({
    createdCount: createdPassageIdSet.size,
    passages,
    rejectedCount: saved.rejectedCount,
    sourceDocumentId: saved.documentId,
    sourceId: source.id,
  })
}

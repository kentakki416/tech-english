import type { IPageFetcher } from "../../../src/client/page-fetcher"
import type { ImportPassage, UrlImportPageCacheRepository, UrlImportRepository } from "../../../src/repository"

/**
 * UrlImportRepository の mock を作る
 */
export const createMockUrlImportRepository = () => ({
  findDocumentPassages: vi.fn<UrlImportRepository["findDocumentPassages"]>(),
  findPassagesByContentHashes: vi.fn<UrlImportRepository["findPassagesByContentHashes"]>(),
  insertCandidates: vi.fn<UrlImportRepository["insertCandidates"]>(),
  prioritizeCollected: vi.fn<UrlImportRepository["prioritizeCollected"]>(),
  rejectCollected: vi.fn<UrlImportRepository["rejectCollected"]>(),
  upsertFetchedDocument: vi.fn<UrlImportRepository["upsertFetchedDocument"]>(),
})

/**
 * UrlImportPageCacheRepository の mock を作る。既定はキャッシュに無い（find は null）
 */
export const createMockUrlImportPageCacheRepository = () => ({
  find: vi.fn<UrlImportPageCacheRepository["find"]>().mockResolvedValue(null),
  save: vi.fn<UrlImportPageCacheRepository["save"]>().mockResolvedValue(),
})

/**
 * ページの取得と抽出（IPageFetcher）の mock を作る
 */
export const createMockPageFetcher = () => ({
  fetchAndExtractPage: vi.fn<IPageFetcher["fetchAndExtractPage"]>(),
})

/**
 * 収集した（collected）本文候補 Getting started を作る
 */
export const buildImportPassage = (overrides: Partial<ImportPassage> = {}): ImportPassage => ({
  id: 10,
  contentHash: "hash-getting-started",
  generatedAt: null,
  status: "collected",
  title: "Getting started",
  ...overrides,
})

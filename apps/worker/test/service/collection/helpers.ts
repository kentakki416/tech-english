import type { GitHubRepositorySource, Source, SourceDocument, WebsiteSource } from "@repo/domain"

import type { GitHubTreeEntry, IGitHubContentClient } from "../../../src/client/github"
import type { CreatePassageInput, MarkCollectedInput, MarkFetchedInput } from "../../../src/repository"

export const NOW = new Date("2026-10-10T03:00:00.000Z")

export const COMMIT_SHA = "commit-sha-latest"

const CREATED_AT = new Date("2026-10-01T00:00:00.000Z")

/**
 * テスト用の GitHub リポジトリのソース（owner/repo の main の docs/** が対象で、まだ収集していないもの）を作る。overrides で項目を上書きする
 */
export const buildGitHubSource = (overrides: Partial<GitHubRepositorySource> = {}): GitHubRepositorySource => ({
  id: 1,
  branch: "main",
  excludeGlobs: [],
  fetchType: "github_repository",
  includeGlobs: ["docs/**"],
  isEnabled: true,
  kind: "docs",
  lastCollectedAt: null,
  lastCollectedCommitSha: null,
  lastCollectedExtractionVersion: null,
  licenseSpdx: "MIT",
  licenseUrl: "https://github.com/owner/repo/blob/main/LICENSE",
  name: "Example docs",
  publicUrlStripPrefix: null,
  publicUrlTemplate: null,
  repository: "owner/repo",
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...overrides,
})

/**
 * テスト用のサイトのソースを作る。overrides で項目を上書きする
 */
export const buildWebsiteSource = (overrides: Partial<WebsiteSource> = {}): WebsiteSource => ({
  id: 2,
  contentSelector: null,
  excludeGlobs: [],
  excludeSelectors: [],
  fetchType: "website",
  includeGlobs: ["/doc/**"],
  isEnabled: true,
  kind: "docs",
  lastCollectedAt: null,
  licenseSpdx: "CC-BY-4.0",
  licenseUrl: "https://example.dev/license",
  name: "Example site",
  siteUrl: "https://example.dev",
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...overrides,
})

/**
 * テスト用の、まだ取得していない文書の記録（docs/a.md）を作る。overrides で項目を上書きする
 */
export const buildSourceDocument = (overrides: Partial<SourceDocument> = {}): SourceDocument => ({
  id: 100,
  blobSha: null,
  commitSha: null,
  contentHash: null,
  extractionVersion: null,
  fetchedAt: null,
  path: "docs/a.md",
  sourceId: 1,
  title: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  ...overrides,
})

/**
 * tree のファイル（blob）のエントリを作る
 */
export const buildBlob = (path: string, sha: string, size = 1_000): GitHubTreeEntry => ({ path, sha, size, type: "blob" })

/**
 * tree のディレクトリ（tree）のエントリを作る
 */
export const buildTree = (path: string, sha: string): GitHubTreeEntry => ({ path, sha, size: null, type: "tree" })

/**
 * word を count 個、空白でつないだ文字列を作る
 */
const buildWords = (word: string, count: number): string => Array.from({ length: count }, () => word).join(" ")

/**
 * h1 のタイトルと、sectionTitles の見出し + 300 語の節を並べた Markdown を作る。節ごとに 1 つの本文候補になる（h1 は最初の節に結合される）
 */
export const buildMarkdown = (sectionTitles: string[]): string =>
  [
    "# Doc",
    ...sectionTitles.map((title) => `## ${title}\n\n${buildWords(title.toLowerCase(), 299)}.\n`),
  ].join("\n")

/**
 * 閉じていない JSX。remark-mdx が throw する
 */
export const BROKEN_MDX = "# Title\n\n<Sandpack>\n\nThe component is never closed.\n"

export type FakeTree = { entries: GitHubTreeEntry[]; isTruncated?: boolean }

export type FakeGitHubOptions = {
  commitSha?: string
  /**
   * path → 本文
   */
  contents?: Record<string, string>
  /**
   * rate limit の残りの初期値。リクエストのたびに 1 減る。null（既定）は常に null を返す
   */
  rateLimitRemaining?: number | null
  /**
   * 非再帰は `{sha}`、再帰は `{sha}?recursive=1` をキーにする
   */
  trees?: Record<string, FakeTree>
}

/**
 * GitHub の client の偽物を作る。options に登録したコミットの SHA・ツリー・本文を返し、登録されていないファイル・ツリーを取りに来たら throw する
 */
export const createFakeGitHubClient = (options: FakeGitHubOptions = {}) => {
  let rateLimitRemaining = options.rateLimitRemaining ?? null
  /**
   * リクエスト 1 回分、rate limit の残りを 1 減らす。残りが null なら何もしない
   */
  const consumeRateLimit = (): void => {
    if (rateLimitRemaining !== null) rateLimitRemaining -= 1
  }
  return {
    getFileContent: vi.fn<IGitHubContentClient["getFileContent"]>(async (_repository, path) => {
      consumeRateLimit()
      const content = options.contents?.[path]
      if (content === undefined) throw new Error(`Unexpected file: ${path}`)
      return content
    }),
    getLatestCommitSha: vi.fn<IGitHubContentClient["getLatestCommitSha"]>(async () => {
      consumeRateLimit()
      return options.commitSha ?? COMMIT_SHA
    }),
    getRateLimitRemaining: vi.fn<IGitHubContentClient["getRateLimitRemaining"]>(() => rateLimitRemaining),
    getTree: vi.fn<IGitHubContentClient["getTree"]>(async (_repository, treeSha, { isRecursive }) => {
      consumeRateLimit()
      const tree = options.trees?.[isRecursive ? `${treeSha}?recursive=1` : treeSha]
      if (!tree) throw new Error(`Unexpected tree: ${treeSha} (recursive: ${isRecursive})`)
      return { entries: tree.entries, isTruncated: tree.isTruncated ?? false }
    }),
  }
}

/**
 * Repository の偽物。upsertByPath は 100 から順に id を振った行を返し、insertIgnoringDuplicates は渡した件数を返す。
 * markCollected は既定で true（行を更新できた）を返し、rejectCollected は既定で 0 を返す
 */
export const createFakeRepo = (options: {
  documents?: SourceDocument[]
  /**
   * findWithCollectedPassages が返す行
   */
  documentsWithCollectedPassages?: SourceDocument[]
  /**
   * findGeneratedOrGeneratingTitles が返す見出し
   */
  generatedTitles?: string[]
  rejectedCount?: number
  source?: Source | null
} = {}) => {
  let nextDocumentId = 100
  return {
    sourceRepository: {
      findById: vi.fn(async (_id: number) => options.source ?? null),
      markCollected: vi.fn(async (_id: number, _input: MarkCollectedInput) => true),
    },
    passageRepository: {
      findGeneratedOrGeneratingTitles: vi.fn(async (_sourceDocumentId: number) => options.generatedTitles ?? []),
      insertIgnoringDuplicates: vi.fn(async (inputs: CreatePassageInput[]) => inputs.length),
      rejectCollected: vi.fn(async (_input: { keepContentHashes: string[]; reason: string; sourceDocumentIds: number[] }) =>
        options.rejectedCount ?? 0),
    },
    sourceDocumentRepository: {
      findBySourceId: vi.fn(async (_sourceId: number) => options.documents ?? []),
      findWithCollectedPassages: vi.fn(async (_sourceId: number) => options.documentsWithCollectedPassages ?? []),
      markFetched: vi.fn(async (_id: number, _input: MarkFetchedInput) => undefined),
      upsertByPath: vi.fn(async (input: { path: string; sourceId: number; title: string | null }) => {
        const id = nextDocumentId
        nextDocumentId += 1
        return buildSourceDocument({ id, path: input.path, sourceId: input.sourceId, title: input.title })
      }),
    },
  }
}

/**
 * 収集の service に渡す deps を、GitHub の client の偽物で作る
 */
export const createDeps = (githubContentClient: ReturnType<typeof createFakeGitHubClient>) => ({
  githubContentClient,
})

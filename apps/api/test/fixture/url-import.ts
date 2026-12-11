import type { PassageChunk } from "@repo/domain"

import type { FetchedPage } from "../../src/client/page-fetcher"

/**
 * URL の取り込みで切り分けた本文候補（PassageChunk）を作る。既定は見出しと段落 1 つの 150 語の「Getting started」で、overrides で項目を上書きする
 */
export const buildChunk = (overrides: Partial<PassageChunk> = {}): PassageChunk => ({
  blocks: [
    { text: "Getting started", type: "heading" },
    { text: "In this tutorial, you'll get a brief introduction to Go programming.", type: "paragraph" },
  ],
  contentHash: "hash-getting-started",
  rejectReasons: [],
  title: "Getting started",
  wordCount: 150,
  ...overrides,
})

/**
 * URL の取り込みで取得したページ（FetchedPage）を作る。既定は Go のチュートリアルのページで、本文候補は buildChunk の既定の 1 つ。overrides で項目を上書きする
 */
export const buildFetchedPage = (overrides: Partial<FetchedPage> = {}): FetchedPage => ({
  chunks: [buildChunk()],
  contentHash: "hash-page",
  extractionVersion: "2026-10-18",
  normalizedUrl: "https://go.dev/doc/tutorial/getting-started",
  path: "/doc/tutorial/getting-started",
  title: "Tutorial: Get started with Go",
  wordCount: 900,
  ...overrides,
})

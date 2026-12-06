import "server-only"

import {
  type GetGrammarCatalogResponse,
  getGrammarCatalogResponseSchema,
  type GetGrammarSectionResponse,
  getGrammarSectionResponseSchema,
  type GetGrammarTestResponse,
  getGrammarTestResponseSchema,
} from "@repo/api-schema"

import { publicApiClient } from "@/libs/public-api-client"

/**
 * api をデプロイしてから最大この秒数、古い中身が残る
 */
const GRAMMAR_CONTENT_REVALIDATE_SECONDS = 3600

export const GRAMMAR_CONTENT_CACHE_TAG = "grammar-content"

const CACHE_OPTIONS = { revalidate: GRAMMAR_CONTENT_REVALIDATE_SECONDS, tags: [GRAMMAR_CONTENT_CACHE_TAG] }

export const grammarContentApi = {
  getCatalog: async (): Promise<GetGrammarCatalogResponse> =>
    getGrammarCatalogResponseSchema.parse(await publicApiClient.get<unknown>("/api/grammar", CACHE_OPTIONS)),
  getSection: async (sectionKey: string): Promise<GetGrammarSectionResponse> =>
    getGrammarSectionResponseSchema.parse(
      await publicApiClient.get<unknown>(`/api/grammar/sections/${encodeURIComponent(sectionKey)}`, CACHE_OPTIONS),
    ),
  getTest: async (chapterKey: string): Promise<GetGrammarTestResponse> =>
    getGrammarTestResponseSchema.parse(
      await publicApiClient.get<unknown>(`/api/grammar/tests/${encodeURIComponent(chapterKey)}`, CACHE_OPTIONS),
    ),
}

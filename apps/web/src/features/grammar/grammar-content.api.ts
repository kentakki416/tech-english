import "server-only"

import {
  type GetGrammarCatalogResponse,
  getGrammarCatalogResponseSchema,
  type GetGrammarSectionResponse,
  getGrammarSectionResponseSchema,
} from "@repo/api-schema"

import { publicApiClient } from "@/libs/public-api-client"

/**
 * api をデプロイしてから最大この秒数、古い中身が残る。急ぐときは web を再デプロイする
 */
const GRAMMAR_CONTENT_REVALIDATE_SECONDS = 3600

const CACHE_OPTIONS = { revalidate: GRAMMAR_CONTENT_REVALIDATE_SECONDS, tags: ["grammar-content"] }

export const grammarContentApi = {
  getCatalog: async (): Promise<GetGrammarCatalogResponse> =>
    getGrammarCatalogResponseSchema.parse(await publicApiClient.get<unknown>("/api/grammar", CACHE_OPTIONS)),
  getSection: async (sectionKey: string): Promise<GetGrammarSectionResponse> =>
    getGrammarSectionResponseSchema.parse(
      await publicApiClient.get<unknown>(`/api/grammar/sections/${encodeURIComponent(sectionKey)}`, CACHE_OPTIONS),
    ),
}

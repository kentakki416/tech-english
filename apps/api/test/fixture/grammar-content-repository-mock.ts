import { filterVisibleGrammarCatalog } from "../../src/lib/grammar-catalog"
import type { GrammarContentRepository } from "../../src/repository"

import { buildGrammarCatalogFixture } from "./grammar-catalog"

/**
 * 既定の getCatalog は fixture の公開した章だけ（第 1 章 alpha）。findSection・findTest は null
 */
export const createMockGrammarContentRepository = () => ({
  findSection: vi.fn<GrammarContentRepository["findSection"]>().mockResolvedValue(null),
  findTest: vi.fn<GrammarContentRepository["findTest"]>().mockResolvedValue(null),
  getCatalog: vi
    .fn<GrammarContentRepository["getCatalog"]>()
    .mockResolvedValue(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false })),
})

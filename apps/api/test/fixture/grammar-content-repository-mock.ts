import { filterVisibleGrammarCatalog } from "@repo/domain"

import type { GrammarContentRepository } from "../../src/repository"

import { buildGrammarCatalogFixture } from "./grammar-catalog"

/**
 * GrammarContentRepository のメソッドを vi.fn にしたモックを作る。既定では getCatalog が fixture の目録の公開した章だけを返し、findSection・findTest は null を返す
 */
export const createMockGrammarContentRepository = () => ({
  findSection: vi.fn<GrammarContentRepository["findSection"]>().mockResolvedValue(null),
  findTest: vi.fn<GrammarContentRepository["findTest"]>().mockResolvedValue(null),
  getCatalog: vi
    .fn<GrammarContentRepository["getCatalog"]>()
    .mockResolvedValue(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false })),
})

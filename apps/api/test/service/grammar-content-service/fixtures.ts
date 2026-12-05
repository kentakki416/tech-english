import type { GrammarContentRepository } from "../../../src/repository"

export const createMockGrammarContentRepository = () => ({
  findSection: vi.fn<GrammarContentRepository["findSection"]>().mockResolvedValue(null),
  findTest: vi.fn<GrammarContentRepository["findTest"]>().mockResolvedValue(null),
  getCatalog: vi.fn<GrammarContentRepository["getCatalog"]>().mockResolvedValue({ parts: [] }),
})

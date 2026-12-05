import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

/**
 * 下書きの出し分けを済ませた中身だけを返す（見えない章は無いものとして扱う）
 */
export interface GrammarContentRepository {
  findSection(sectionKey: string): Promise<GrammarCatalogSection | null>
  findTest(chapterKey: string): Promise<GrammarCatalogTest | null>
  getCatalog(): Promise<GrammarCatalog>
}

import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/domain"

/**
 * 下書きの出し分けを済ませた中身だけを返す（見えない章は無いものとして扱う）
 */
export interface GrammarContentRepository {
  /**
   * 節のキーが一致する文法の節を返す。無い・見えない章の節なら null
   */
  findSection(sectionKey: string): Promise<GrammarCatalogSection | null>
  /**
   * 章のキーが一致する章の章末テストを返す。無い・見えない章なら null
   */
  findTest(chapterKey: string): Promise<GrammarCatalogTest | null>
  /**
   * 見えない章を除いた文法のカタログ（部・章・節・章末テスト）全体を返す
   */
  getCatalog(): Promise<GrammarCatalog>
}

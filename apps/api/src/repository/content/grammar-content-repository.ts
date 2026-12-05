import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

import { filterVisibleGrammarCatalog } from "../../lib/grammar-catalog"
import type { GrammarContentRepository } from "../grammar-content-repository"

/**
 * カタログをメモリに持つ（中身を変えるのは api のデプロイだけで、package と api の版がそろうため）
 */
export class PackageGrammarContentRepository implements GrammarContentRepository {
  private _catalog: GrammarCatalog
  private _sectionsByKey: ReadonlyMap<string, GrammarCatalogSection>
  private _testsByChapterKey: ReadonlyMap<string, GrammarCatalogTest>

  constructor(options: { catalog: GrammarCatalog; includeDrafts: boolean }) {
    this._catalog = filterVisibleGrammarCatalog(options.catalog, { includeDrafts: options.includeDrafts })
    const chapters = this._catalog.parts.flatMap((part) => part.chapters)
    this._sectionsByKey = new Map(chapters.flatMap((chapter) => chapter.sections.map((section) => [section.key, section] as const)))
    this._testsByChapterKey = new Map(chapters.map((chapter) => [chapter.key, chapter.test] as const))
  }

  public async findSection(sectionKey: string): Promise<GrammarCatalogSection | null> {
    return this._sectionsByKey.get(sectionKey) ?? null
  }

  public async findTest(chapterKey: string): Promise<GrammarCatalogTest | null> {
    return this._testsByChapterKey.get(chapterKey) ?? null
  }

  public async getCatalog(): Promise<GrammarCatalog> {
    return this._catalog
  }
}

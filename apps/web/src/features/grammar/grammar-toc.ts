import type { GetGrammarCatalogResponse, GetGrammarProgressResponse, GrammarChapter, GrammarSectionSummary } from "@repo/api-schema"

export type GrammarSectionPosition = {
  chapter: GrammarChapter
  section: GrammarSectionSummary
  sectionIndex: number
}

export type GrammarPageLink = {
  href: string
  label: string
}

/**
 * 節のキーの最初の `.` を `/` にする（章のキーにも節の名前にも `.` は無い）
 */
export const buildGrammarSectionHref = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

export const buildGrammarTestHref = (chapterKey: string): string => `/grammar/${chapterKey}/test`

export const buildGrammarSectionKey = (chapterKey: string, sectionName: string): string => `${chapterKey}.${sectionName}`

export const listGrammarChapters = (catalog: GetGrammarCatalogResponse): GrammarChapter[] =>
  catalog.parts.flatMap(part => part.chapters)

export const findGrammarSectionPosition = (catalog: GetGrammarCatalogResponse, sectionKey: string): GrammarSectionPosition | null => {
  for (const chapter of listGrammarChapters(catalog)) {
    const sectionIndex = chapter.sections.findIndex(section => section.key === sectionKey)
    if (sectionIndex >= 0) return { chapter, section: chapter.sections[sectionIndex], sectionIndex }
  }
  return null
}

/**
 * 章のトップのページはまだ無いので、章の最初の節を章の入り口にする。節の無い章は入り口が無いので null
 */
export const buildGrammarChapterEntryHref = (chapter: GrammarChapter): string | null =>
  chapter.sections[0] ? buildGrammarSectionHref(chapter.sections[0].key) : null

export const formatGrammarSectionNumber = (chapterNumber: number, sectionNumber: number): string =>
  `${chapterNumber}-${sectionNumber}`

export const formatGrammarMinutes = (minutes: number): string => `約 ${minutes} 分`

const buildSectionLink = (chapter: GrammarChapter, section: GrammarSectionSummary): GrammarPageLink => ({
  href: buildGrammarSectionHref(section.key),
  label: `${formatGrammarSectionNumber(chapter.number, section.number)} ${section.title}`,
})

/**
 * 前後は章の中だけ。章の最初の節に前は無く、章の最後の節の次は章末テスト
 */
export const resolveAdjacentGrammarPages = (
  position: GrammarSectionPosition,
): { next: GrammarPageLink, previous: GrammarPageLink | null } => {
  const { chapter, sectionIndex } = position
  const previousSection: GrammarSectionSummary | undefined = chapter.sections[sectionIndex - 1]
  const nextSection: GrammarSectionSummary | undefined = chapter.sections[sectionIndex + 1]
  return {
    next: nextSection ? buildSectionLink(chapter, nextSection) : { href: buildGrammarTestHref(chapter.key), label: "章末テスト" },
    previous: previousSection ? buildSectionLink(chapter, previousSection) : null,
  }
}

export type GrammarSectionState = "completed" | "in_progress" | "not_started"

/**
 * 行が無い節は始めていない（get が undefined）
 */
export const buildGrammarSectionStateMap = (progress: GetGrammarProgressResponse): ReadonlyMap<string, GrammarSectionState> =>
  new Map(progress.sections.map(row => [row.section_key, row.completed_at === null ? "in_progress" : "completed"]))

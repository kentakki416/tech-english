import type { GetGrammarCatalogResponse, GetGrammarProgressResponse, GrammarChapter, GrammarSectionSummary } from "@repo/api-schema"

import { GRAMMAR_SECTION_KIND_LABELS, type GrammarLevel } from "./grammar-labels"

export type GrammarSectionPosition = {
  chapter: GrammarChapter
  section: GrammarSectionSummary
  sectionIndex: number
}

export type GrammarPageLink = {
  href: string
  label: string
}

export const buildGrammarChapterHref = (chapterKey: string): string => `/grammar/${chapterKey}`

/**
 * 節のキーの最初の `.` を `/` にする（章のキーにも節の名前にも `.` は無い）
 */
export const buildGrammarSectionHref = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

export const buildGrammarTestHref = (chapterKey: string): string => `/grammar/${chapterKey}/test`

export const buildGrammarSectionKey = (chapterKey: string, sectionName: string): string => `${chapterKey}.${sectionName}`

export const listGrammarChapters = (catalog: GetGrammarCatalogResponse): GrammarChapter[] =>
  catalog.parts.flatMap(part => part.chapters)

export const findGrammarChapter = (catalog: GetGrammarCatalogResponse, chapterKey: string): { chapter: GrammarChapter, level: GrammarLevel } | null => {
  for (const part of catalog.parts) {
    const chapter = part.chapters.find(candidate => candidate.key === chapterKey)
    if (chapter) return { chapter, level: part.level }
  }
  return null
}

export const findGrammarSectionPosition = (catalog: GetGrammarCatalogResponse, sectionKey: string): GrammarSectionPosition | null => {
  for (const chapter of listGrammarChapters(catalog)) {
    const sectionIndex = chapter.sections.findIndex(section => section.key === sectionKey)
    if (sectionIndex >= 0) return { chapter, section: chapter.sections[sectionIndex], sectionIndex }
  }
  return null
}

export const formatGrammarSectionNumber = (chapterNumber: number, sectionNumber: number): string =>
  `${chapterNumber}-${sectionNumber}`

export const formatGrammarMinutes = (minutes: number): string => `約 ${minutes} 分`

export const formatGrammarSectionLabel = (chapterNumber: number, section: Pick<GrammarSectionSummary, "number" | "title">): string =>
  `${formatGrammarSectionNumber(chapterNumber, section.number)} ${section.title}`

const buildSectionLink = (chapter: GrammarChapter, section: GrammarSectionSummary): GrammarPageLink => ({
  href: buildGrammarSectionHref(section.key),
  label: formatGrammarSectionLabel(chapter.number, section),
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

export type GrammarProgress = GetGrammarProgressResponse

export type GrammarTestProgress = GrammarProgress["tests"][number]

const GRAMMAR_CHAPTER_STATES = ["not_started", "in_progress", "completed"] as const

export type GrammarChapterState = (typeof GRAMMAR_CHAPTER_STATES)[number]

export type GrammarChapterStateFilter = "all" | GrammarChapterState

export type GrammarSectionState = GrammarChapterState

export type GrammarChapterProgressSummary = {
  completedSectionCount: number
  isOnlyTestRemaining: boolean
  sectionCount: number
  state: GrammarChapterState
  test: GrammarTestProgress | null
}

export type GrammarContinueTarget = {
  chapterLabel: string
  chapterNumber: number
  href: string
  isStarted: boolean
  /**
   * test は節を全部終えて章末テストをまだ受けていない章（行き先は章末テスト）
   */
  kind: GrammarSectionSummary["kind"] | "test"
  minutes: number
  /**
   * 行き先の名前（節は「6-2 時制と助動詞」、章末テストは「第 6 章 受動態 章末テスト」）
   */
  sectionLabel: string
}

export type GrammarChapterPrimaryAction = {
  /**
   * 行き先の節（または章末テスト）の名前と所要時間
   */
  caption: string
  href: string
  label: string
}

/**
 * 章末テストを採点して、合格の印がまだの章（完了の章）の受け直しの行き先
 */
export type GrammarRetakeTest = {
  /**
   * 「最高 3 / 9」
   */
  bestScore: string
  chapterLabel: string
  chapterNumber: number
  href: string
  minutes: number
}

export type GrammarStepAfterAllChapters = {
  caption: string
  href: string
  label: string
  title: string
}

export type GrammarChapterCardValue = {
  /**
   * null は自分の進みを出さない（ログインしていないとき）
   */
  completedSectionCount: number | null
  description: string
  href: string
  isOnlyTestRemaining: boolean
  isPro: boolean
  isTestPassed: boolean
  key: string
  kindCounts: string
  level: GrammarLevel
  minutesText: string
  number: number
  retakeTest: GrammarRetakeTest | null
  sectionCount: number
  state: GrammarChapterState
  title: string
  topSources: GrammarChapter["top_sources"]
}

export type GrammarPartValue = {
  chapters: GrammarChapterCardValue[]
  key: string
  level: GrammarLevel
  title: string
}

export const formatGrammarChapterLabel = (chapter: Pick<GrammarChapter, "number" | "title">): string =>
  `第 ${chapter.number} 章 ${chapter.title}`

const indexSectionProgress = (progress: GrammarProgress) =>
  new Map(progress.sections.map(row => [row.section_key, row]))

export const buildGrammarSectionStateMap = (progress: GrammarProgress): ReadonlyMap<string, GrammarSectionState> =>
  new Map(progress.sections.map(row => [row.section_key, row.completed_at === null ? "in_progress" : "completed"]))

export const findGrammarTestProgress = (progress: GrammarProgress, chapterKey: string): GrammarTestProgress | null =>
  progress.tests.find(test => test.chapter_key === chapterKey) ?? null

/**
 * 全部の節を終えて章末テストを採点した章を完了にする。合格は問わず、別の札で出す（合格を条件にすると、不合格の人の章がいつまでも途中に見える。
 * ボードのマスも採点で埋まる）。節を全部終えて未受験の章と、章末テストだけ先に受けた章は途中
 */
const summarizeGrammarChapterProgress = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterProgressSummary => {
  const rows = indexSectionProgress(progress)
  const startedRows = chapter.sections.flatMap(section => rows.get(section.key) ?? [])
  const completedSectionCount = startedRows.filter(row => row.completed_at !== null).length
  const test = findGrammarTestProgress(progress, chapter.key)
  const areAllSectionsCompleted = chapter.sections.length > 0 && completedSectionCount === chapter.sections.length
  const state: GrammarChapterState = areAllSectionsCompleted && test !== null
    ? "completed"
    : startedRows.length > 0 || test !== null ? "in_progress" : "not_started"
  return { completedSectionCount, isOnlyTestRemaining: areAllSectionsCompleted && test === null, sectionCount: chapter.sections.length, state, test }
}

/**
 * 分母は採点したときの問題の数（合格の判定と同じ数で、教材の問題の数が後から変わっても点と合否が食い違わない）
 */
export const formatGrammarTestBestScore = (test: GrammarTestProgress): string | null =>
  test.best_correct_count === null ? null : `最高 ${test.best_correct_count} / ${test.exercise_count}`

/**
 * 受け直しを出すのは完了の章だけ。章末テストだけ先に受けて節が残る章は、道の先（残りの節）を主にする
 */
const buildGrammarRetakeTest = (chapter: GrammarChapter, summary: GrammarChapterProgressSummary): GrammarRetakeTest | null => {
  const { test } = summary
  const bestScore = test && formatGrammarTestBestScore(test)
  if (summary.state !== "completed" || !test || test.is_passed || !bestScore) return null
  return {
    bestScore,
    chapterLabel: formatGrammarChapterLabel(chapter),
    chapterNumber: chapter.number,
    href: buildGrammarTestHref(chapter.key),
    minutes: chapter.test.minutes,
  }
}

/**
 * 2 つ以上あれば番号の小さい章
 */
const findFirstGrammarRetakeTest = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarRetakeTest | null => {
  for (const chapter of listGrammarChapters(catalog)) {
    const retakeTest = buildGrammarRetakeTest(chapter, summarizeGrammarChapterProgress(chapter, progress))
    if (retakeTest) return retakeTest
  }
  return null
}

export const resolveGrammarStepAfterAllChapters = (retakeTest: GrammarRetakeTest | null): GrammarStepAfterAllChapters => {
  if (retakeTest === null) {
    return { caption: "それまでは、読みたい記事を選んで読みましょう", href: "/passages", label: "読みたい記事を選ぶ", title: "次の章を準備しています" }
  }
  return {
    caption: `合格の印がまだです（${retakeTest.bestScore}、${formatGrammarMinutes(retakeTest.minutes)}）`,
    href: retakeTest.href,
    label: "章末テストを受け直す",
    title: `${retakeTest.chapterLabel} 章末テスト`,
  }
}

const findFirstIncompleteGrammarSection = (chapter: GrammarChapter, progress: GrammarProgress): GrammarSectionSummary | null => {
  const rows = indexSectionProgress(progress)
  return chapter.sections.find(section => (rows.get(section.key)?.completed_at ?? null) === null) ?? null
}

const buildContinueTarget = (chapter: GrammarChapter, section: GrammarSectionSummary, isStarted: boolean): GrammarContinueTarget => ({
  chapterLabel: formatGrammarChapterLabel(chapter),
  chapterNumber: chapter.number,
  href: buildGrammarSectionHref(section.key),
  isStarted,
  kind: section.kind,
  minutes: section.minutes,
  sectionLabel: formatGrammarSectionLabel(chapter.number, section),
})

const buildTestContinueTarget = (chapter: GrammarChapter): GrammarContinueTarget => ({
  chapterLabel: formatGrammarChapterLabel(chapter),
  chapterNumber: chapter.number,
  href: buildGrammarTestHref(chapter.key),
  isStarted: true,
  kind: "test",
  minutes: chapter.test.minutes,
  sectionLabel: `${formatGrammarChapterLabel(chapter)} 章末テスト`,
})

/**
 * 本の順で、始めた章のうち一番前の章の最初の未完了の節（節を全部終えて章末テストをまだ受けていない章は、その章末テスト）。
 * 始めた章が全部終わっていれば、まだ始めていない一番前の章の最初の節。全部終わっていれば null。
 * 章末テストを出すのは、ボードの 1 本道で章末テストのマスがユニットの最後にあり、受けるまで現在地がそこに止まるため（次の章へ送ると、ボードの次のマスと食い違う）。
 * 最後に開いた節（時刻）で決めないのは、api が節ごとの最後の時刻を返さず、教科書は順に進むのが基本だから
 */
export const resolveGrammarContinueTarget = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarContinueTarget | null => {
  const chapters = listGrammarChapters(catalog)
  for (const chapter of chapters) {
    const summary = summarizeGrammarChapterProgress(chapter, progress)
    if (summary.isOnlyTestRemaining) return buildTestContinueTarget(chapter)
    if (summary.state !== "in_progress") continue
    const section = findFirstIncompleteGrammarSection(chapter, progress)
    if (section) return buildContinueTarget(chapter, section, true)
  }
  const firstNotStarted = chapters.find(chapter => summarizeGrammarChapterProgress(chapter, progress).state === "not_started")
  const firstSection = firstNotStarted?.sections[0]
  if (!firstNotStarted || !firstSection) return null
  const hasStartedAny = progress.sections.length > 0 || progress.tests.length > 0
  return buildContinueTarget(firstNotStarted, firstSection, hasStartedAny)
}

/**
 * 「続きから」の行き先が残っていれば null（見える章をすべて終えるまでは、受け直しより道の先を主にする）
 */
export const findGrammarRetakeTestAfterAllChapters = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarRetakeTest | null =>
  resolveGrammarContinueTarget(catalog, progress) === null ? findFirstGrammarRetakeTest(catalog, progress) : null

export const resolveGrammarContinueButtonLabel = (target: GrammarContinueTarget): string => {
  if (target.kind === "test") return "章末テストを受ける"
  return target.isStarted ? "続きから読む" : `第 ${target.chapterNumber} 章から始める`
}

export const parseGrammarChapterStateFilter = (value: string | null | undefined): GrammarChapterStateFilter =>
  GRAMMAR_CHAPTER_STATES.find(state => state === value) ?? "all"

export const filterGrammarChapters = <T extends { state: GrammarChapterState }>(chapters: readonly T[], filter: GrammarChapterStateFilter): T[] =>
  filter === "all" ? [...chapters] : chapters.filter(chapter => chapter.state === filter)

const formatSectionCaption = (chapter: GrammarChapter, section: GrammarSectionSummary): string =>
  `${formatGrammarSectionLabel(chapter.number, section)}・${formatGrammarMinutes(section.minutes)}`

export const resolveGrammarChapterPrimaryAction = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterPrimaryAction => {
  const summary = summarizeGrammarChapterProgress(chapter, progress)
  const firstSection = chapter.sections[0]
  const testAction = {
    caption: `${chapter.test.title}・${chapter.test.exercise_count} 問・${formatGrammarMinutes(chapter.test.minutes)}`,
    href: buildGrammarTestHref(chapter.key),
    label: "章末テストを受ける",
  }
  if (!firstSection) return testAction
  const firstSectionAction = (label: string) => ({ caption: formatSectionCaption(chapter, firstSection), href: buildGrammarSectionHref(firstSection.key), label })
  if (summary.state === "not_started") return firstSectionAction("始める")
  const incomplete = findFirstIncompleteGrammarSection(chapter, progress)
  if (incomplete) {
    return {
      caption: formatSectionCaption(chapter, incomplete),
      href: buildGrammarSectionHref(incomplete.key),
      label: `続きから ${formatGrammarSectionNumber(chapter.number, incomplete.number)}`,
    }
  }
  if (summary.isOnlyTestRemaining) return testAction
  const retakeTest = buildGrammarRetakeTest(chapter, summary)
  if (retakeTest) {
    return { caption: `章末テスト ${retakeTest.bestScore}（${formatGrammarMinutes(retakeTest.minutes)}）`, href: retakeTest.href, label: "章末テストを受け直す" }
  }
  return firstSectionAction("もう一度読む")
}

export const findNextGrammarChapter = (catalog: GetGrammarCatalogResponse, chapterKey: string): GrammarChapter | null => {
  const chapters = listGrammarChapters(catalog)
  const index = chapters.findIndex(chapter => chapter.key === chapterKey)
  return index >= 0 ? chapters[index + 1] ?? null : null
}

const formatGrammarChapterMinutes = (chapter: GrammarChapter): string =>
  `約 ${chapter.minutes} 分 + テスト ${chapter.test.minutes} 分`

export const formatGrammarSectionKindCounts = (chapter: GrammarChapter, length: "long" | "short"): string => {
  const readCount = chapter.sections.filter(section => section.kind === "read").length
  return `${GRAMMAR_SECTION_KIND_LABELS.read[length]} ${readCount} / ${GRAMMAR_SECTION_KIND_LABELS.practice[length]} ${chapter.sections.length - readCount}`
}

export const formatGrammarCatalogCount = (catalog: GetGrammarCatalogResponse): string => {
  const chapters = listGrammarChapters(catalog)
  const sectionCount = chapters.reduce((sum, chapter) => sum + chapter.sections.length, 0)
  return `全 ${chapters.length} 章、節 ${sectionCount}`
}

export const buildGrammarPartValues = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarPartValue[] =>
  catalog.parts
    .filter(part => part.chapters.length > 0)
    .map(part => ({
      chapters: part.chapters.map(chapter => {
        const summary = summarizeGrammarChapterProgress(chapter, progress)
        return {
          completedSectionCount: summary.completedSectionCount,
          description: chapter.description,
          href: buildGrammarChapterHref(chapter.key),
          isOnlyTestRemaining: summary.isOnlyTestRemaining,
          isPro: chapter.required_plan === "pro",
          isTestPassed: summary.test?.is_passed ?? false,
          key: chapter.key,
          kindCounts: formatGrammarSectionKindCounts(chapter, "long"),
          level: part.level,
          minutesText: formatGrammarChapterMinutes(chapter),
          number: chapter.number,
          retakeTest: buildGrammarRetakeTest(chapter, summary),
          sectionCount: summary.sectionCount,
          state: summary.state,
          title: chapter.title,
          topSources: chapter.top_sources,
        }
      }),
      key: part.key,
      level: part.level,
      title: part.title,
    }))

export const forTesting = {
  findFirstGrammarRetakeTest,
  formatGrammarChapterMinutes,
  summarizeGrammarChapterProgress,
}

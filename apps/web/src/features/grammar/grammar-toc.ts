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

/**
 * 文法の章のトップの頁の URL（`/grammar/{章のキー}`）を作る
 */
export const buildGrammarChapterHref = (chapterKey: string): string => `/grammar/${chapterKey}`

/**
 * 文法の節の頁の URL（`/grammar/{章のキー}/{節の名前}`）を、節のキーの最初の `.` を `/` にして作る（章のキーにも節の名前にも `.` は無い）
 */
export const buildGrammarSectionHref = (sectionKey: string): string => `/grammar/${sectionKey.replace(".", "/")}`

/**
 * 節の頁の確認問題の区画の id。`#` の先にすると、その区画を開く URL になる
 */
export const GRAMMAR_EXERCISES_ID = "exercises"

/**
 * 文法の節の頁の、確認問題の区画を開く URL（`/grammar/{章のキー}/{節の名前}#exercises`）を作る
 */
export const buildGrammarExercisesHref = (sectionKey: string): string => `${buildGrammarSectionHref(sectionKey)}#${GRAMMAR_EXERCISES_ID}`

/**
 * 章末テストの頁の URL（`/grammar/{章のキー}/test`）を作る
 */
export const buildGrammarTestHref = (chapterKey: string): string => `/grammar/${chapterKey}/test`

/**
 * 章のキーと節の名前から、節のキー（`{章のキー}.{節の名前}`）を作る
 */
export const buildGrammarSectionKey = (chapterKey: string, sectionName: string): string => `${chapterKey}.${sectionName}`

/**
 * 解説書の目次の章を、部をまたいで本の順に並べる
 */
export const listGrammarChapters = (catalog: GetGrammarCatalogResponse): GrammarChapter[] =>
  catalog.parts.flatMap(part => part.chapters)

/**
 * 解説書の目次から章（chapterKey）を探し、章とその部の難易度を返す。無ければ null
 */
export const findGrammarChapter = (catalog: GetGrammarCatalogResponse, chapterKey: string): { chapter: GrammarChapter, level: GrammarLevel } | null => {
  for (const part of catalog.parts) {
    const chapter = part.chapters.find(candidate => candidate.key === chapterKey)
    if (chapter) return { chapter, level: part.level }
  }
  return null
}

/**
 * 解説書の目次から節（sectionKey）を探し、節・その章・章の中での位置を返す。無ければ null
 */
export const findGrammarSectionPosition = (catalog: GetGrammarCatalogResponse, sectionKey: string): GrammarSectionPosition | null => {
  for (const chapter of listGrammarChapters(catalog)) {
    const sectionIndex = chapter.sections.findIndex(section => section.key === sectionKey)
    if (sectionIndex >= 0) return { chapter, section: chapter.sections[sectionIndex], sectionIndex }
  }
  return null
}

/**
 * 節の番号を「章の番号-節の番号」（6-2）にする
 */
export const formatGrammarSectionNumber = (chapterNumber: number, sectionNumber: number): string =>
  `${chapterNumber}-${sectionNumber}`

/**
 * 所要時間を「約 N 分」にする。「約」・数・「分」の間は改行しない空白で、途中で折り返さない
 */
export const formatGrammarMinutes = (minutes: number): string => `約\u00a0${minutes}\u00a0分`

/**
 * 節の名前を「6-2 {題}」にする
 */
export const formatGrammarSectionLabel = (chapterNumber: number, section: Pick<GrammarSectionSummary, "number" | "title">): string =>
  `${formatGrammarSectionNumber(chapterNumber, section.number)} ${section.title}`

/**
 * 節の頁へのリンク（URL と「6-2 {題}」）を作る
 */
const buildSectionLink = (chapter: GrammarChapter, section: GrammarSectionSummary): GrammarPageLink => ({
  href: buildGrammarSectionHref(section.key),
  label: formatGrammarSectionLabel(chapter.number, section),
})

/**
 * 節の頁の前後のリンクを決める。前後は章の中だけで、章の最初の節に前は無く（null）、章の最後の節の次は章末テスト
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
  /**
   * 今のプランでは確認問題と章末テストに鍵がかかる（api の locked_chapter_keys にある）
   */
  isLocked: boolean
  isOnlyTestRemaining: boolean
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

/**
 * 章の名前を「第 6 章 {題}」にする
 */
export const formatGrammarChapterLabel = (chapter: Pick<GrammarChapter, "number" | "title">): string =>
  `第 ${chapter.number} 章 ${chapter.title}`

/**
 * 自分の文法の進みの節の行を、節のキーから引ける Map にする
 */
const indexSectionProgress = (progress: GrammarProgress) =>
  new Map(progress.sections.map(row => [row.section_key, row]))

/**
 * 節のキーから、自分の節の状態（完了していれば completed、始めただけなら in_progress）を引ける Map を作る。始めていない節は入らない
 */
export const buildGrammarSectionStateMap = (progress: GrammarProgress): ReadonlyMap<string, GrammarSectionState> =>
  new Map(progress.sections.map(row => [row.section_key, row.completed_at === null ? "in_progress" : "completed"]))

/**
 * 自分の文法の進みから、章（chapterKey）の章末テストの進みを返す。採点していなければ null
 */
export const findGrammarTestProgress = (progress: GrammarProgress, chapterKey: string): GrammarTestProgress | null =>
  progress.tests.find(test => test.chapter_key === chapterKey) ?? null

/**
 * 章の自分の進み（終えた節の数・節の数・状態・章末テストの進み・章末テストだけが残っているか）をまとめる。全部の節を終えて章末テストを採点した章は
 * completed（合格は問わない）、節を全部終えて未受験の章と、節か章末テストを 1 つでも始めた章は in_progress、ほかは not_started
 */
const summarizeGrammarChapterProgress = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterProgressSummary => {
  const sectionRowsByKey = indexSectionProgress(progress)
  const startedRows = chapter.sections.flatMap(section => sectionRowsByKey.get(section.key) ?? [])
  const completedSectionCount = startedRows.filter(row => row.completed_at !== null).length
  const test = findGrammarTestProgress(progress, chapter.key)
  const areAllSectionsCompleted = chapter.sections.length > 0 && completedSectionCount === chapter.sections.length
  /**
   * 合格は問わず、別の札で出す。合格を条件にすると、不合格の人の章がいつまでも途中に見える（ボードのマスも採点で埋まる）
   */
  const state: GrammarChapterState = areAllSectionsCompleted && test !== null
    ? "completed"
    : startedRows.length > 0 || test !== null ? "in_progress" : "not_started"
  return { completedSectionCount, isOnlyTestRemaining: areAllSectionsCompleted && test === null, sectionCount: chapter.sections.length, state, test }
}

/**
 * 章末テストの最高点を「最高 7 / 9」にする。採点していなければ null。
 * 分母は採点したときの問題の数（合格の判定と同じ数で、教材の問題の数が後から変わっても点と合否が食い違わない）
 */
export const formatGrammarTestBestScore = (test: GrammarTestProgress): string | null =>
  test.best_correct_count === null ? null : `最高 ${test.best_correct_count} / ${test.exercise_count}`

/**
 * 完了の章で章末テストの合格の印がまだなら、受け直しの行き先（最高点・章の名前・URL・所要時間）を作る。そうでなければ null
 */
const buildGrammarRetakeTest = (chapter: GrammarChapter, summary: GrammarChapterProgressSummary): GrammarRetakeTest | null => {
  const { test } = summary
  const bestScore = test && formatGrammarTestBestScore(test)
  /**
   * 受け直しを出すのは完了の章だけ。章末テストだけ先に受けて節が残る章は、道の先（残りの節）を主にする
   */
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
 * 目次の章のうち、今のプランで問題を解ける（api の locked_chapter_keys に無い）章を本の順に返す
 */
const listUnlockedGrammarChapters = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarChapter[] =>
  listGrammarChapters(catalog).filter(chapter => !progress.locked_chapter_keys.includes(chapter.key))

/**
 * 鍵のかかった（api の locked_chapter_keys にある）章のうち、節が残るか章末テストに合格していない章があるかを返す
 */
export const hasUnfinishedLockedGrammarChapter = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): boolean =>
  listGrammarChapters(catalog)
    .filter(chapter => progress.locked_chapter_keys.includes(chapter.key))
    .some((chapter) => {
      const summary = summarizeGrammarChapterProgress(chapter, progress)
      return summary.state !== "completed" || summary.test?.is_passed !== true
    })

/**
 * 受け直しを出す章のうち、本の順で最初（番号の小さい章）の受け直しの行き先を返す。鍵のかかった章は除く。無ければ null
 */
const findFirstGrammarRetakeTest = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarRetakeTest | null => {
  for (const chapter of listUnlockedGrammarChapters(catalog, progress)) {
    const retakeTest = buildGrammarRetakeTest(chapter, summarizeGrammarChapterProgress(chapter, progress))
    if (retakeTest) return retakeTest
  }
  return null
}

/**
 * 解ける章をすべて終え、今のプランで問題に鍵のかかった章が残るときの次の一歩。次の章を準備しているとは言わず、残りの章の問題は Pro で解けることと、
 * Free でも読める解説・読解を伝える
 */
export const GRAMMAR_STEP_WITH_LOCKED_CHAPTERS: GrammarStepAfterAllChapters = {
  caption: "解説はどの章も読めます。読解の記事も選んで読めます",
  href: "/passages",
  label: "読みたい記事を選ぶ",
  title: "残りの章の問題は Pro で解けます",
}

/**
 * 見える章をすべて終えた後の次の一歩（題・説明・ボタンの文・行き先）を決める。受け直しの章があればその章末テスト、
 * 無ければ hasUnfinishedLockedChapter（鍵のかかった章に節か章末テストの合格が残る）なら GRAMMAR_STEP_WITH_LOCKED_CHAPTERS、それも無ければ読解の記事を選ぶ案内
 */
export const resolveGrammarStepAfterAllChapters = (retakeTest: GrammarRetakeTest | null, hasUnfinishedLockedChapter: boolean): GrammarStepAfterAllChapters => {
  if (retakeTest === null && hasUnfinishedLockedChapter) return GRAMMAR_STEP_WITH_LOCKED_CHAPTERS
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

/**
 * 章の中で、最初のまだ完了していない節を返す。全部完了していれば null
 */
const findFirstIncompleteGrammarSection = (chapter: GrammarChapter, progress: GrammarProgress): GrammarSectionSummary | null => {
  const sectionRowsByKey = indexSectionProgress(progress)
  return chapter.sections.find(section => (sectionRowsByKey.get(section.key)?.completed_at ?? null) === null) ?? null
}

/**
 * 「続きから」の行き先を、章の節（section）で作る
 */
const buildContinueTarget = (chapter: GrammarChapter, section: GrammarSectionSummary, isStarted: boolean): GrammarContinueTarget => ({
  chapterLabel: formatGrammarChapterLabel(chapter),
  chapterNumber: chapter.number,
  href: buildGrammarSectionHref(section.key),
  isStarted,
  kind: section.kind,
  minutes: section.minutes,
  sectionLabel: formatGrammarSectionLabel(chapter.number, section),
})

/**
 * 「続きから」の行き先を、章の章末テストで作る
 */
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
 * 文法の「続きから」の行き先を決める。本の順で、始めた章のうち一番前の章の最初の未完了の節（節を全部終えて章末テストをまだ受けていない章は、その章末テスト）。
 * 始めた章が全部終わっていれば、まだ始めていない一番前の章の最初の節。全部終わっていれば null。鍵のかかった章は、ボードと同じく飛ばす
 */
export const resolveGrammarContinueTarget = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarContinueTarget | null => {
  const chapters = listUnlockedGrammarChapters(catalog, progress)
  /**
   * 最後に開いた節（時刻）で決めないのは、api が節ごとの最後の時刻を返さず、教科書は順に進むのが基本だから
   */
  for (const chapter of chapters) {
    const summary = summarizeGrammarChapterProgress(chapter, progress)
    /**
     * 章末テストを出すのは、ボードの 1 本道で章末テストのマスがユニットの最後にあり、受けるまで現在地がそこに止まるため（次の章へ送ると、ボードの次のマスと食い違う）
     */
    if (summary.isOnlyTestRemaining) return buildTestContinueTarget(chapter)
    if (summary.state !== "in_progress") continue
    const section = findFirstIncompleteGrammarSection(chapter, progress)
    if (section) return buildContinueTarget(chapter, section, true)
  }
  const firstNotStartedChapter = chapters.find(chapter => summarizeGrammarChapterProgress(chapter, progress).state === "not_started")
  const firstSection = firstNotStartedChapter?.sections[0]
  if (!firstNotStartedChapter || !firstSection) return null
  const hasStartedAny = progress.sections.length > 0 || progress.tests.length > 0
  return buildContinueTarget(firstNotStartedChapter, firstSection, hasStartedAny)
}

/**
 * 見える章をすべて終えた後に出す、章末テストの受け直しの行き先を返す。「続きから」の行き先が残っていれば null（見える章をすべて終えるまでは、受け直しより道の先を主にする）
 */
export const findGrammarRetakeTestAfterAllChapters = (catalog: GetGrammarCatalogResponse, progress: GrammarProgress): GrammarRetakeTest | null =>
  resolveGrammarContinueTarget(catalog, progress) === null ? findFirstGrammarRetakeTest(catalog, progress) : null

/**
 * 「続きから」のボタンの文を決める。章末テストなら「章末テストを受ける」、始めていれば「続きから読む」、まだなら「第 N 章から始める」
 */
export const resolveGrammarContinueButtonLabel = (target: GrammarContinueTarget): string => {
  if (target.kind === "test") return "章末テストを受ける"
  return target.isStarted ? "続きから読む" : `第 ${target.chapterNumber} 章から始める`
}

/**
 * URL のクエリの値を、章の状態の絞り込みにする。知らない値は all
 */
export const parseGrammarChapterStateFilter = (value: string | null | undefined): GrammarChapterStateFilter =>
  GRAMMAR_CHAPTER_STATES.find(state => state === value) ?? "all"

/**
 * 章を、状態の絞り込み（all なら全部）で絞る
 */
export const filterGrammarChapters = <T extends { state: GrammarChapterState }>(chapters: readonly T[], filter: GrammarChapterStateFilter): T[] =>
  filter === "all" ? [...chapters] : chapters.filter(chapter => chapter.state === filter)

/**
 * 節の名前と所要時間を「6-2 {題}・約 N 分」にする
 */
const formatSectionCaption = (chapter: GrammarChapter, section: GrammarSectionSummary): string =>
  `${formatGrammarSectionLabel(chapter.number, section)}・${formatGrammarMinutes(section.minutes)}`

/**
 * 章のトップの主要ボタン（文・行き先・行き先の説明）を決める。節が無い章は章末テスト。まだ始めていなければ最初の節で「始める」、
 * 未完了の節があればその節で「続きから」、章末テストだけが残っていれば章末テスト、受け直しがあれば章末テストの受け直し、全部終えていれば最初の節で「もう一度読む」
 */
export const resolveGrammarChapterPrimaryAction = (chapter: GrammarChapter, progress: GrammarProgress): GrammarChapterPrimaryAction => {
  const summary = summarizeGrammarChapterProgress(chapter, progress)
  const firstSection = chapter.sections[0]
  const testAction = {
    caption: `${chapter.test.title}・${chapter.test.exercise_count} 問・${formatGrammarMinutes(chapter.test.minutes)}`,
    href: buildGrammarTestHref(chapter.key),
    label: "章末テストを受ける",
  }
  if (!firstSection) return testAction
  /**
   * 章の最初の節へのボタンを、label の文で作る
   */
  const buildFirstSectionAction = (label: string) => ({ caption: formatSectionCaption(chapter, firstSection), href: buildGrammarSectionHref(firstSection.key), label })
  if (summary.state === "not_started") return buildFirstSectionAction("始める")
  const incompleteSection = findFirstIncompleteGrammarSection(chapter, progress)
  if (incompleteSection) {
    return {
      caption: formatSectionCaption(chapter, incompleteSection),
      href: buildGrammarSectionHref(incompleteSection.key),
      label: `続きから ${formatGrammarSectionNumber(chapter.number, incompleteSection.number)}`,
    }
  }
  if (summary.isOnlyTestRemaining) return testAction
  const retakeTest = buildGrammarRetakeTest(chapter, summary)
  if (retakeTest) {
    return { caption: `章末テスト ${retakeTest.bestScore}（${formatGrammarMinutes(retakeTest.minutes)}）`, href: retakeTest.href, label: "章末テストを受け直す" }
  }
  return buildFirstSectionAction("もう一度読む")
}

/**
 * 本の順で、章（chapterKey）の次の章を返す。最後の章・見つからないときは null
 */
export const findNextGrammarChapter = (catalog: GetGrammarCatalogResponse, chapterKey: string): GrammarChapter | null => {
  const chapters = listGrammarChapters(catalog)
  const chapterIndex = chapters.findIndex(chapter => chapter.key === chapterKey)
  return chapterIndex >= 0 ? chapters[chapterIndex + 1] ?? null : null
}

/**
 * 章の所要時間を「約 N 分 + テスト M 分」にする
 */
const formatGrammarChapterMinutes = (chapter: GrammarChapter): string =>
  `約 ${chapter.minutes} 分 + テスト ${chapter.test.minutes} 分`

/**
 * 章の読む節と解く節の数を「読む節 3 / 解く節 2」（length が short なら「読む 3 / 解く 2」）にする
 */
export const formatGrammarSectionKindCounts = (chapter: GrammarChapter, length: "long" | "short"): string => {
  const readCount = chapter.sections.filter(section => section.kind === "read").length
  return `${GRAMMAR_SECTION_KIND_LABELS.read[length]} ${readCount} / ${GRAMMAR_SECTION_KIND_LABELS.practice[length]} ${chapter.sections.length - readCount}`
}

/**
 * 解説書の目次の章と節の数を「全 N 章、節 M」にする
 */
export const formatGrammarCatalogCount = (catalog: GetGrammarCatalogResponse): string => {
  const chapters = listGrammarChapters(catalog)
  const sectionCount = chapters.reduce((sum, chapter) => sum + chapter.sections.length, 0)
  return `全 ${chapters.length} 章、節 ${sectionCount}`
}

/**
 * 目次の頁に出す、部ごとの章のカードの値（章の情報と自分の進み・受け直し）を作る。章の無い部は除く
 */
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
          isLocked: progress.locked_chapter_keys.includes(chapter.key),
          isOnlyTestRemaining: summary.isOnlyTestRemaining,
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

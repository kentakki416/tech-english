import { parseDocument } from "yaml"
import type { z } from "zod"

import {
  buildGrammarTestKey,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_TEST_SECTION_NAME,
  type GrammarCatalog,
  type GrammarCatalogChapter,
  type GrammarCatalogExample,
  type GrammarCatalogExercise,
  type GrammarCatalogFigure,
  type GrammarCatalogSection,
  type GrammarCatalogTest,
} from "@repo/domain"

import { convertMarkdownToBlocks } from "../markdown/convert-markdown-to-blocks"
import { splitHighlightedText } from "../markdown/split-highlighted-text"
import { countNoteBalance, splitSectionSource } from "../markdown/split-section-source"
import { bookSchema, chapterSchema, testSchema } from "../schema/chapter"
import type { ExampleInput } from "../schema/example"
import { type ExerciseInput, findDuplicates } from "../schema/exercise"
import type { FigureInput } from "../schema/figure"
import { sectionFrontmatterSchema } from "../schema/section"

import {
  type ContentIssue,
  createContentError,
  createContentWarning,
  hasContentError,
  isContentIssueCode,
} from "./content-issue"

export type ContentFiles = ReadonlyMap<string, string>

export type IllustrationSizes = ReadonlyMap<string, number>

type SectionFile = {
  name: string
  path: string
}

const SECTION_FILE_PATTERN = /^(\d{2})-([a-z0-9-]+)\.md$/

/**
 * 画面の読み込みを重くしないための、挿絵 1 枚の上限
 */
const ILLUSTRATION_MAX_BYTES = 150 * 1024

/**
 * 教材の YAML を読む。読めなければ yaml_invalid のエラーを issues に足して null を返す。読めた値が null（空のファイル）のこともあるので、値は包んで返す。
 * firstLine は YAML の 1 行目のファイルの行（節の frontmatter は先頭の `---` の次の 2 行目）で、エラーの行をファイルの行に直すのに使う
 */
const parseYaml = (text: string, where: string, issues: ContentIssue[], firstLine: number): { value: unknown } | null => {
  const document = parseDocument(text)
  const [error] = document.errors
  if (error) {
    const yamlLine = error.linePos?.[0].line
    const fileLine = yamlLine === undefined ? undefined : yamlLine + firstLine - 1
    /**
     * yaml のエラーの文の「at line N」も YAML の中の行なので、ファイルの行に置き換える
     */
    const message = fileLine === undefined ? error.message : error.message.replace(`at line ${yamlLine},`, `at line ${fileLine},`)
    issues.push(createContentError("yaml_invalid", fileLine === undefined ? where : `${where}:${fileLine}行`, `YAML として読めない: ${message}`))
    return null
  }
  return { value: document.toJS() }
}

/**
 * 値が null でないオブジェクトかを判定し、Record<string, unknown> に絞り込む
 */
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null

/**
 * エラーの場所を `01-basics.md#error-thrown` の形で示すため、Zod の issue の path がたどる最初の配列の要素の key か id を返す。
 * 配列の要素を通らない path や、key・id が文字列でないときは null
 */
const findItemLabel = (value: unknown, path: readonly (number | string)[]): string | null => {
  const itemDepth = path.findIndex((segment) => typeof segment === "number") + 1
  if (itemDepth === 0) return null
  const arrayItem = path.slice(0, itemDepth).reduce<unknown>((current, segment) => (isRecord(current) ? current[segment] : undefined), value)
  if (!isRecord(arrayItem)) return null
  const label = arrayItem.key ?? arrayItem.id
  return typeof label === "string" ? label : null
}

/**
 * Zod の検査のエラーを、教材の検査のエラーに変える。スキーマが params.code で付けたコードがあればそのコードを、無ければ schema_invalid にし、
 * 場所には配列の要素の key か id を付ける
 */
const convertZodIssues = (error: z.ZodError, where: string, value: unknown): ContentIssue[] =>
  error.issues.map((issue) => {
    const customCode: unknown = issue.code === "custom" ? issue.params?.code : undefined
    const label = findItemLabel(value, issue.path)
    const issuePath = issue.path.join(".")
    return createContentError(
      isContentIssueCode(customCode) ? customCode : "schema_invalid",
      label ? `${where}#${label}` : where,
      issuePath ? `${issuePath}: ${issue.message}` : issue.message,
    )
  })

/**
 * 読んだ YAML の値をスキーマで検査して返す。YAML が読めていない（parsedYaml が null）ときと検査に通らないときは null を返し、通らなければエラーを issues に足す
 */
const parseWithSchema = <T extends z.ZodTypeAny>(
  schema: T,
  parsedYaml: { value: unknown } | null,
  where: string,
  issues: ContentIssue[],
): z.infer<T> | null => {
  if (!parsedYaml) return null
  const result = schema.safeParse(parsedYaml.value)
  if (result.success) return result.data
  issues.push(...convertZodIssues(result.error, where, parsedYaml.value))
  return null
}

/**
 * 教材の例文の入力を、カタログの例文の形にする。英文の [[ ]] は強調の区切り（enSegments）に分ける
 */
const convertExample = (input: ExampleInput): GrammarCatalogExample => ({
  id: input.id,
  code: input.code ?? null,
  contextJa: input.context_ja ?? null,
  en: input.en,
  enSegments: splitHighlightedText(input.en),
  ja: input.ja,
  source: input.source,
})

/**
 * 教材の図の入力を、カタログの図の形（文の図解か挿絵）にする
 */
const convertFigure = (input: FigureInput): GrammarCatalogFigure =>
  input.kind === "sentence_diagram"
    ? {
      id: input.id,
      captionJa: input.caption_ja,
      kind: input.kind,
      segments: input.segments.map((segment) => ({ labelJa: segment.label_ja, role: segment.role, text: segment.text })),
      sentence: input.sentence,
    }
    : {
      id: input.id,
      alt: input.alt,
      captionJa: input.caption_ja ?? null,
      height: input.height,
      kind: input.kind,
      src: input.src,
      width: input.width,
    }

/**
 * 教材の設問の入力を、カタログの設問の形にする（選択・並べ替え・穴埋めで答えの項目が違う）
 */
const convertExercise = (input: ExerciseInput): GrammarCatalogExercise => {
  const exerciseBase = {
    contextJa: input.context_ja ?? null,
    explanationJa: input.explanation_ja,
    hintJa: input.hint_ja ?? null,
    key: input.key,
    mistakeJa: input.mistake_ja,
    promptJa: input.prompt_ja,
    source: input.source,
  }
  switch (input.type) {
  case "choice":
    return { ...exerciseBase, answer: input.answer, choices: input.choices, sentence: input.sentence, type: input.type }
  case "reorder":
    return { ...exerciseBase, answers: input.answers, tokens: input.tokens, type: input.type }
  case "fill_blank":
    return { ...exerciseBase, accepted: input.accepted, sentence: input.sentence, type: input.type }
  }
}

/**
 * 設問の中に、設問の形式（GRAMMAR_EXERCISE_TYPES の選択・並べ替え・穴埋め）が全部そろっているかを判定する
 */
const hasAllExerciseTypes = (exercises: readonly GrammarCatalogExercise[]): boolean =>
  GRAMMAR_EXERCISE_TYPES.every((type) => exercises.some((exercise) => exercise.type === type))

/**
 * 章のディレクトリの直下の Markdown を、節のファイル（`{2 桁の番号}-{節の名前}.md`）と、ファイル名がその形でないもの（misnamedPaths）に分けて、パスの順に返す
 */
const listSectionFiles = (files: ContentFiles, chapterKey: string): { misnamedPaths: string[], sectionFiles: SectionFile[] } => {
  const markdownPaths = [...files.keys()]
    .filter((filePath) => filePath.startsWith(`${chapterKey}/`) && filePath.endsWith(".md") && !filePath.slice(chapterKey.length + 1).includes("/"))
    .sort((a, b) => (a < b ? -1 : 1))
  return {
    misnamedPaths: markdownPaths.filter((filePath) => !SECTION_FILE_PATTERN.test(filePath.slice(chapterKey.length + 1))),
    sectionFiles: markdownPaths.flatMap((filePath) => {
      const match = SECTION_FILE_PATTERN.exec(filePath.slice(chapterKey.length + 1))
      return match ? [{ name: match[2], path: filePath }] : []
    }),
  }
}

/**
 * 例文のうち、code の中に英文（[[ ]] を除いたもの）がそのまま入っていないものごとに、code_without_sentence の注意を作る
 */
const findCodeWithoutSentenceIssues = (examples: readonly ExampleInput[], where: string): ContentIssue[] =>
  examples
    .filter((example) => example.code !== undefined && !example.code.includes(example.en.replace(/\[\[|\]\]/g, "")))
    .map((example) => createContentWarning("code_without_sentence", `${where}#${example.id}`, "code の中に英文がそのまま入っていない"))

/**
 * 図のうち挿絵について、ファイルが無いもの・ILLUSTRATION_MAX_BYTES より大きいものごとにエラーを作る。illustrationSizes は挿絵の配信のパスごとのバイト数
 */
const findIllustrationIssues = (figures: readonly GrammarCatalogFigure[], illustrationSizes: IllustrationSizes, where: string): ContentIssue[] =>
  figures.flatMap((figure) => {
    if (figure.kind !== "illustration") return []
    const illustrationBytes = illustrationSizes.get(figure.src)
    if (illustrationBytes === undefined) {
      return [createContentError("illustration_missing", `${where}#${figure.id}`, `挿絵のファイルが無い: ${figure.src}`)]
    }
    if (illustrationBytes > ILLUSTRATION_MAX_BYTES) {
      return [createContentError("illustration_too_large", `${where}#${figure.id}`, `挿絵が ${ILLUSTRATION_MAX_BYTES} バイトより大きい: ${illustrationBytes}`)]
    }
    return []
  })

/**
 * 節の Markdown（frontmatter と本文）を検査して、カタログの節を作る。見つけたエラー・注意は issues に足し、frontmatter が無い・読めないときは null を返す
 */
const buildSection = ({
  chapterKey,
  file,
  files,
  issues,
  number,
}: {
  chapterKey: string
  file: SectionFile
  files: ContentFiles
  issues: ContentIssue[]
  number: number
}): GrammarCatalogSection | null => {
  const where = file.path
  const sectionSource = splitSectionSource(files.get(where) ?? "")
  if (!sectionSource) {
    issues.push(createContentError("frontmatter_missing", where, "frontmatter（--- で囲む）が無い"))
    return null
  }
  if (countNoteBalance(sectionSource.body) !== 0) {
    issues.push(createContentError("note_unbalanced", where, ":::note と ::: の対応が取れていない"))
  }
  const sectionFrontmatter = parseWithSchema(sectionFrontmatterSchema, parseYaml(sectionSource.frontmatter, where, issues, 2), where, issues)
  if (!sectionFrontmatter) return null

  if (sectionFrontmatter.key !== `${chapterKey}.${file.name}`) {
    issues.push(createContentError("section_key_mismatch", where, `節のキーがファイル名と合わない: ${sectionFrontmatter.key} != ${chapterKey}.${file.name}`))
  }
  if (file.name === GRAMMAR_TEST_SECTION_NAME) {
    issues.push(createContentError("section_name_reserved", where, `節の名前に ${GRAMMAR_TEST_SECTION_NAME} は使えない（章末テストの URL と重なる）`))
  }
  const examples = sectionFrontmatter.examples.map(convertExample)
  const figures = sectionFrontmatter.figures.map(convertFigure)
  const { blocks, issues: bodyIssues } = convertMarkdownToBlocks({
    body: sectionSource.body,
    examples: new Map(examples.map((example) => [example.id, example])),
    figures: new Map(figures.map((figure) => [figure.id, figure])),
    firstLine: sectionSource.bodyFirstLine,
    where,
  })
  issues.push(...bodyIssues, ...findCodeWithoutSentenceIssues(sectionFrontmatter.examples, where))
  return {
    blocks,
    chapterKey,
    examples,
    exercises: sectionFrontmatter.exercises.map(convertExercise),
    figures,
    key: sectionFrontmatter.key,
    kind: sectionFrontmatter.kind,
    minutes: sectionFrontmatter.minutes,
    name: file.name,
    number,
    status: sectionFrontmatter.status,
    summary: sectionFrontmatter.summary,
    title: sectionFrontmatter.title,
  }
}

/**
 * 章末テストの test.yaml を検査して、カタログの章末テストを作る。エラーは issues に足し、ファイルが無い・読めないときは null を返す
 */
const buildTest = ({
  chapterKey,
  files,
  issues,
}: {
  chapterKey: string
  files: ContentFiles
  issues: ContentIssue[]
}): GrammarCatalogTest | null => {
  const where = `${chapterKey}/test.yaml`
  const testYaml = files.get(where)
  if (testYaml === undefined) {
    issues.push(createContentError("chapter_missing", where, "章末テストの test.yaml が無い"))
    return null
  }
  const test = parseWithSchema(testSchema, parseYaml(testYaml, where, issues, 1), where, issues)
  if (!test) return null

  if (test.key !== buildGrammarTestKey(chapterKey)) {
    issues.push(createContentError("test_key_mismatch", where, `key は ${buildGrammarTestKey(chapterKey)}`))
  }
  const exercises = test.exercises.map(convertExercise)
  if (!hasAllExerciseTypes(exercises)) {
    issues.push(createContentError("test_exercise_types", where, "章末テストに 3 形式がそろっていない"))
  }
  return {
    chapterKey,
    exercises,
    key: test.key,
    minutes: test.minutes,
    status: test.status,
    title: test.title,
  }
}

/**
 * 章の _chapter.yaml と、章の節・章末テストのファイルを検査して、カタログの章を作る。エラーは issues に足す。
 * 章のファイルが無い・読めない、作れない節や章末テストがある、節と章末テストの status がそろわないときは null を返す
 */
const buildChapter = ({
  chapterKey,
  files,
  issues,
  number,
}: {
  chapterKey: string
  files: ContentFiles
  issues: ContentIssue[]
  number: number
}): GrammarCatalogChapter | null => {
  const where = `${chapterKey}/_chapter.yaml`
  const chapterYaml = files.get(where)
  if (chapterYaml === undefined) {
    issues.push(createContentError("chapter_missing", chapterKey, "章のディレクトリか _chapter.yaml が無い"))
    return null
  }
  const chapter = parseWithSchema(chapterSchema, parseYaml(chapterYaml, where, issues, 1), where, issues)
  if (!chapter) return null
  if (chapter.key !== chapterKey) issues.push(createContentError("chapter_key_mismatch", where, "key がディレクトリ名と合わない"))

  const { misnamedPaths, sectionFiles } = listSectionFiles(files, chapterKey)
  misnamedPaths.forEach((filePath) => {
    issues.push(createContentError("section_order_mismatch", filePath, "節のファイル名が {2 桁の番号}-{英小文字・数字・-}.md の形でなく、sections と照らせない"))
  })
  const sectionKeysFromFiles = sectionFiles.map((file) => `${chapterKey}.${file.name}`)
  findDuplicates(sectionKeysFromFiles).forEach((key) => issues.push(createContentError("duplicate_key", where, `節のキーが重複: ${key}`)))
  if (sectionKeysFromFiles.join(",") !== chapter.sections.join(",")) {
    issues.push(createContentError("section_order_mismatch", where, `sections の順とファイルの順が合わない: ${chapter.sections.join(", ")} / ${sectionKeysFromFiles.join(", ")}`))
  }
  const sections = sectionFiles
    .map((file, index) => buildSection({ chapterKey, file, files, issues, number: index + 1 }))
    .filter((section): section is GrammarCatalogSection => section !== null)
  const test = buildTest({ chapterKey, files, issues })
  if (sections.length !== sectionFiles.length || !test) return null

  if (!hasAllExerciseTypes(sections.flatMap((section) => section.exercises))) {
    issues.push(createContentError("chapter_exercise_types", where, "章の確認問題に 3 形式がそろっていない"))
  }
  const contentStatuses = new Set([...sections.map((section) => section.status), test.status])
  if (contentStatuses.size > 1) {
    issues.push(createContentError("chapter_status_mixed", where, "章の中の節と章末テストの status がそろっていない"))
    return null
  }
  return {
    description: chapter.description,
    goalsJa: chapter.goals_ja,
    key: chapterKey,
    number,
    requiredPlan: chapter.required_plan,
    sections,
    status: test.status,
    test,
    title: chapter.title,
  }
}

/**
 * 教材の全部（files）を検査して、文法の目次（カタログ）を作る。エラーが 1 つでもあれば catalog は null（注意は issues に入るだけ）
 */
export const buildGrammarCatalog = ({ files }: { files: ContentFiles }): { catalog: GrammarCatalog | null, issues: ContentIssue[] } => {
  const issues: ContentIssue[] = []
  const bookText = files.get("_book.yaml")
  if (bookText === undefined) {
    issues.push(createContentError("chapter_missing", "_book.yaml", "_book.yaml が無い"))
    return { catalog: null, issues }
  }
  const book = parseWithSchema(bookSchema, parseYaml(bookText, "_book.yaml", issues, 1), "_book.yaml", issues)
  if (!book) return { catalog: null, issues }

  const chapterKeys = book.parts.flatMap((part) => part.chapters)
  findDuplicates(chapterKeys).forEach((key) => issues.push(createContentError("duplicate_key", "_book.yaml", `章の重複: ${key}`)))

  const parts = book.parts.map((part) => ({
    chapters: part.chapters
      .map((chapterKey) => buildChapter({ chapterKey, files, issues, number: chapterKeys.indexOf(chapterKey) + 1 }))
      .filter((chapter): chapter is GrammarCatalogChapter => chapter !== null),
    key: part.key,
    level: part.level,
    title: part.title,
  }))
  return { catalog: hasContentError(issues) ? null : { parts }, issues }
}

/**
 * カタログの全部の節の挿絵について、ファイルが無いもの・大きすぎるもののエラーを集める。illustrationSizes は挿絵の配信のパスごとのバイト数
 */
export const findGrammarIllustrationIssues = ({
  catalog,
  illustrationSizes,
}: {
  catalog: GrammarCatalog
  illustrationSizes: IllustrationSizes
}): ContentIssue[] =>
  catalog.parts
    .flatMap((part) => part.chapters)
    .flatMap((chapter) => chapter.sections)
    .flatMap((section) => findIllustrationIssues(section.figures, illustrationSizes, section.key))

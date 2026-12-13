import { parseDocument } from "yaml"
import type { z } from "zod"

import {
  findSurfaceRange,
  PASSAGE_DIFFICULTIES,
  type StarterVocabularyCatalog,
  type StarterVocabularyCatalogEntry,
  type StarterVocabularyStatus,
} from "@repo/domain"

import {
  hasBalancedBackquotes,
  type StarterVocabularyEntryInput,
  starterVocabularyEntrySchema,
  starterVocabularyFileSchema,
} from "../schema/entry"

import { type ContentIssue, createContentError, createContentWarning, hasContentError } from "./content-issue"
import { orderStarterVocabularyEntries } from "./order-starter-vocabulary"

export type ContentFiles = ReadonlyMap<string, string>

type LocatedEntry = {
  entry: StarterVocabularyCatalogEntry
  where: string
}

const FILE_NAME_PATTERN = /^\d{2}-([a-z0-9-]+)\.yaml$/

/**
 * 学校で習う意味とずれる語を集めた分野。ずれを補足に書かないと、学習者が学校の意味のまま読む
 */
const NOTE_REQUIRED_CATEGORIES: readonly string[] = ["shifted-meanings"]

/**
 * カードの裏で大きく出す意味の長さの目安
 */
const MEANING_WARN_LENGTH = 30

/**
 * カードの裏で例文が 2 行に収まる長さの目安
 */
const SENTENCE_WARN_LENGTH = 150

/**
 * Zod の検査のエラーを、教材の検査のエラー（schema_invalid）に変える
 */
const convertZodIssues = (error: z.ZodError, where: string): ContentIssue[] =>
  error.issues.map((issue) =>
    createContentError("schema_invalid", where, issue.path.length > 0 ? `${issue.path.join(".")}: ${issue.message}` : issue.message))

/**
 * 分野のファイルの YAML を読む。読めなければ yaml_invalid のエラーを issues に足して null を返す
 */
const parseYaml = (text: string, where: string, issues: ContentIssue[]): { value: unknown } | null => {
  const document = parseDocument(text)
  const [error] = document.errors
  if (error) {
    issues.push(createContentError("yaml_invalid", where, `YAML として読めない: ${error.message}`))
    return null
  }
  return { value: document.toJS() }
}

/**
 * 1 語の中身の組み合わせ（表記が例文にあるか・補足の要る分野か・長さの目安）を検査し、エラーと注意を返す
 */
const findEntryIssues = (input: StarterVocabularyEntryInput, category: string, where: string): ContentIssue[] => {
  const issues: ContentIssue[] = []
  const range = findSurfaceRange(input.sentence, input.surface)
  if (!range) {
    issues.push(createContentError("surface_not_found", where, `surface「${input.surface}」が sentence に語として無い（大文字小文字も区別する）`))
  }
  /**
   * カードは例文の中の最初の出現を強調し、インラインコードの中は強調できない
   */
  if (range && !hasBalancedBackquotes(input.sentence.slice(0, range.startOffset))) {
    issues.push(createContentError("surface_in_code", where, `surface「${input.surface}」の最初の出現がインラインコードの中にある`))
  }
  if (input.note_ja === null && NOTE_REQUIRED_CATEGORIES.includes(category)) {
    issues.push(createContentError("note_missing", where, `${category} の語は note_ja（学校で習う意味とのずれ）が要る`))
  }
  if (input.meaning_ja.length > MEANING_WARN_LENGTH) {
    issues.push(createContentWarning("meaning_too_long", where, `meaning_ja が ${input.meaning_ja.length} 文字（${MEANING_WARN_LENGTH} 文字以内が目安）`))
  }
  if (input.sentence.length > SENTENCE_WARN_LENGTH) {
    issues.push(createContentWarning("sentence_too_long", where, `sentence が ${input.sentence.length} 文字（${SENTENCE_WARN_LENGTH} 文字以内が目安）`))
  }
  return issues
}

/**
 * 1 語の入力を、カタログの 1 語の形にする
 */
const convertEntry = (input: StarterVocabularyEntryInput, category: string, status: StarterVocabularyStatus): StarterVocabularyCatalogEntry => ({
  category,
  citation: input.citation,
  difficulty: input.difficulty,
  lemma: input.lemma,
  meaningJa: input.meaning_ja,
  noteJa: input.note_ja,
  partOfSpeech: input.part_of_speech,
  sentence: input.sentence,
  sentenceJa: input.sentence_ja,
  source: input.source,
  status,
  surface: input.surface,
})

/**
 * 分野のファイル 1 つを検査し、検査を通った語を場所（`{ファイル名}#{見出し語}`）つきで返す。エラーと注意は issues に足す
 */
const readCategoryFile = (fileName: string, text: string, issues: ContentIssue[]): LocatedEntry[] => {
  const fileNameMatch = FILE_NAME_PATTERN.exec(fileName)
  if (!fileNameMatch) {
    issues.push(createContentError("file_name_invalid", fileName, "ファイル名は `{2 桁の番号}-{分野のキー}.yaml`"))
    return []
  }
  const parsedYaml = parseYaml(text, fileName, issues)
  if (!parsedYaml) return []
  const fileResult = starterVocabularyFileSchema.safeParse(parsedYaml.value)
  if (!fileResult.success) {
    issues.push(...convertZodIssues(fileResult.error, fileName))
    return []
  }
  const { category, entries, status } = fileResult.data
  if (category !== fileNameMatch[1]) {
    issues.push(createContentError("category_mismatch", fileName, `category「${category}」がファイル名の分野のキー「${fileNameMatch[1]}」と違う`))
  }
  return entries.flatMap((value, index) => {
    const result = starterVocabularyEntrySchema.safeParse(value)
    if (!result.success) {
      issues.push(...convertZodIssues(result.error, `${fileName}#${index}`))
      return []
    }
    const where = `${fileName}#${result.data.lemma}`
    issues.push(...findEntryIssues(result.data, category, where))
    return [{ entry: convertEntry(result.data, category, status), where }]
  })
}

/**
 * 全ファイルをまたいだ重なりを検査する。見出し語と例文（大文字小文字と空白をならす）の重複はエラー、
 * 空白・ハイフン・記号を除くと同じになる見出し語（setup と set up）は注意
 */
const findDuplicateIssues = (located: readonly LocatedEntry[]): ContentIssue[] => {
  const issues: ContentIssue[] = []
  const lemmaWheres = new Map<string, string>()
  const sentenceWheres = new Map<string, string>()
  const foldedLemmaWheres = new Map<string, string>()
  located.forEach(({ entry, where }) => {
    const sameLemma = lemmaWheres.get(entry.lemma)
    if (sameLemma) issues.push(createContentError("lemma_duplicated", where, `見出し語が ${sameLemma} と重複している`))
    lemmaWheres.set(entry.lemma, sameLemma ?? where)

    const sentenceKey = entry.sentence.toLowerCase().replace(/\s+/g, " ")
    const sameSentence = sentenceWheres.get(sentenceKey)
    if (sameSentence) issues.push(createContentError("sentence_duplicated", where, `sentence が ${sameSentence} と同じ`))
    sentenceWheres.set(sentenceKey, sameSentence ?? where)

    const foldedLemma = entry.lemma.replace(/[^a-z0-9]/g, "")
    const similarLemma = foldedLemmaWheres.get(foldedLemma)
    if (similarLemma && !sameLemma) {
      issues.push(createContentWarning("lemma_similar", where, `空白・記号を除くと ${similarLemma} と同じ見出し語（別の語なら問題ない）`))
    }
    foldedLemmaWheres.set(foldedLemma, similarLemma ?? where)
  })
  return issues
}

/**
 * 分野のファイル（ファイル名 → 中身）を検査し、エラーが無ければ、語を新しい単語として出す順に並べたカタログを返す。
 * ファイルはファイル名の順に読む（分野を混ぜるときの分野の順になる）。エラーがあれば catalog は null
 */
export const buildStarterVocabularyCatalog = ({ files }: { files: ContentFiles }): { catalog: StarterVocabularyCatalog | null; issues: ContentIssue[] } => {
  const issues: ContentIssue[] = []
  const located = [...files.keys()]
    .sort()
    .flatMap((fileName) => readCategoryFile(fileName, files.get(fileName) ?? "", issues))
  issues.push(...findDuplicateIssues(located))
  if (hasContentError(issues)) return { catalog: null, issues }
  return { catalog: { entries: orderStarterVocabularyEntries(located.map(({ entry }) => entry)) }, issues }
}

/**
 * カタログの語の数を、公開・下書きと難しさごとに数えた 1 行の文字列にする
 */
export const summarizeStarterVocabularyCatalog = (catalog: StarterVocabularyCatalog): string => {
  const publishedCount = catalog.entries.filter((entry) => entry.status === "published").length
  const difficultyCounts = PASSAGE_DIFFICULTIES
    .map((difficulty) => `${difficulty}: ${catalog.entries.filter((entry) => entry.difficulty === difficulty).length}`)
    .join(" / ")
  return `最初の束: ${catalog.entries.length} 語（公開 ${publishedCount}・下書き ${catalog.entries.length - publishedCount}）。難しさ ${difficultyCounts}`
}

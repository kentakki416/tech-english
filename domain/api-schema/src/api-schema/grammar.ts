import { z } from "zod"

import {
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
  PLANS,
} from "@repo/domain"

export { GRAMMAR_NOTE_TONE_TITLES } from "@repo/domain"

// ========================================================
// 共通: 文法の解説書の中身
// ========================================================

/**
 * 本文の文字のひとかたまり（太字・コードの印つき）
 */
export const grammarRunSchema = z.object({
  bold: z.boolean(),
  code: z.boolean(),
  text: z.string(),
})

/**
 * 見出しのブロック。anchor は目次から飛ぶための id
 */
const grammarHeadingBlockSchema = z.object({
  anchor: z.string(),
  level: z.union([z.literal(2), z.literal(3)]),
  text: z.string(),
  type: z.literal("heading"),
})

/**
 * 段落のブロック
 */
const grammarParagraphBlockSchema = z.object({
  runs: z.array(grammarRunSchema),
  type: z.literal("paragraph"),
})

/**
 * 箇条書きのブロック
 */
const grammarListBlockSchema = z.object({
  items: z.array(z.array(grammarRunSchema)),
  ordered: z.boolean(),
  type: z.literal("list"),
})

/**
 * 表のブロック
 */
const grammarTableBlockSchema = z.object({
  header: z.array(z.array(grammarRunSchema)),
  rows: z.array(z.array(z.array(grammarRunSchema))),
  type: z.literal("table"),
})

/**
 * コードのブロック
 */
const grammarCodeBlockSchema = z.object({
  lang: z.string().nullable(),
  text: z.string(),
  type: z.literal("code"),
})

/**
 * 例文。en_segments は学ぶ部分（highlight）とそれ以外に分けた英文
 */
export const grammarExampleSchema = z.object({
  id: z.string(),
  code: z.string().nullable(),
  context_ja: z.string().nullable(),
  en_segments: z.array(z.object({ highlight: z.boolean(), text: z.string() })),
  ja: z.string(),
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
})

/**
 * 図（挿絵か構文図）
 */
export const grammarFigureSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    alt: z.string(),
    caption_ja: z.string().nullable(),
    height: z.number().int().positive(),
    kind: z.literal("illustration"),
    src: z.string(),
    width: z.number().int().positive(),
  }),
  z.object({
    id: z.string(),
    caption_ja: z.string(),
    kind: z.literal("sentence_diagram"),
    segments: z.array(z.object({ label_ja: z.string(), role: z.enum(GRAMMAR_FIGURE_ROLES), text: z.string() })),
    sentence: z.string(),
  }),
])

/**
 * 例文のブロック
 */
const grammarExampleBlockSchema = z.object({ example: grammarExampleSchema, type: z.literal("example") })

/**
 * 図のブロック
 */
const grammarFigureBlockSchema = z.object({ figure: grammarFigureSchema, type: z.literal("figure") })

/**
 * 注意・こつの囲み。中に置けるのは段落と箇条書きだけ
 */
const grammarNoteBlockSchema = z.object({
  blocks: z.array(z.discriminatedUnion("type", [grammarListBlockSchema, grammarParagraphBlockSchema])),
  tone: z.enum(GRAMMAR_NOTE_TONES),
  type: z.literal("note"),
})

/**
 * 節の本文のブロック
 */
export const grammarBlockSchema = z.discriminatedUnion("type", [
  grammarCodeBlockSchema,
  grammarExampleBlockSchema,
  grammarFigureBlockSchema,
  grammarHeadingBlockSchema,
  grammarListBlockSchema,
  grammarNoteBlockSchema,
  grammarParagraphBlockSchema,
  grammarTableBlockSchema,
])

/**
 * 設問の形式に共通の項目
 */
const grammarPublicExerciseBaseSchema = z.object({
  context_ja: z.string().nullable(),
  hint_ja: z.string().nullable(),
  key: z.string(),
  prompt_ja: z.string(),
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
})

/**
 * 公開の設問。正解・解説・よくある間違いは持たない（答えた後に記録の API が返す）。4 択の choices は教材の順
 */
export const grammarPublicExerciseSchema = z.discriminatedUnion("type", [
  grammarPublicExerciseBaseSchema.extend({
    choices: z.array(z.string()).length(4),
    sentence: z.string(),
    type: z.literal("choice"),
  }),
  grammarPublicExerciseBaseSchema.extend({
    sentence: z.string(),
    type: z.literal("fill_blank"),
  }),
  grammarPublicExerciseBaseSchema.extend({
    tokens: z.array(z.string()),
    type: z.literal("reorder"),
  }),
])

// ========================================================
// GET /api/grammar - 解説書の目次
// ========================================================

/**
 * 目次の節。number は章の中の 1 から、name は節のキーの「.」の後ろ（URL の節の部分）
 */
const grammarSectionSummarySchema = z.object({
  exercise_count: z.number().int(),
  key: z.string(),
  kind: z.enum(GRAMMAR_SECTION_KINDS),
  minutes: z.number().int(),
  name: z.string(),
  number: z.number().int().positive(),
  summary: z.string(),
  title: z.string(),
})

/**
 * 目次の章末テスト
 */
const grammarTestSummarySchema = z.object({
  exercise_count: z.number().int(),
  key: z.string(),
  minutes: z.number().int(),
  title: z.string(),
})

/**
 * 目次の章。number は部をまたぐ本の通し番号。minutes と exercise_count は節の合計（章末テストを含めない）。
 * top_sources は章の例文の出どころを多い順に 2 つまで
 */
const grammarChapterSchema = z.object({
  description: z.string(),
  exercise_count: z.number().int(),
  goals_ja: z.array(z.string()),
  key: z.string(),
  minutes: z.number().int(),
  number: z.number().int().positive(),
  required_plan: z.enum(PLANS),
  sections: z.array(grammarSectionSummarySchema),
  test: grammarTestSummarySchema,
  title: z.string(),
  top_sources: z.array(z.enum(GRAMMAR_EXAMPLE_SOURCES)).max(2),
})

/**
 * 解説書の目次のレスポンススキーマ。見える章（本番は公開した章だけ）を本の順に並べる
 */
export const getGrammarCatalogResponseSchema = z.object({
  parts: z.array(
    z.object({
      chapters: z.array(grammarChapterSchema),
      key: z.string(),
      level: z.enum(GRAMMAR_LEVELS),
      title: z.string(),
    }),
  ),
})

// ========================================================
// GET /api/grammar/sections/:section_key - 節の中身
// ========================================================

/**
 * 節の中身のパスパラメータスキーマ
 */
export const getGrammarSectionPathParamSchema = z.object({
  section_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
})

/**
 * 節の中身のレスポンススキーマ
 */
export const getGrammarSectionResponseSchema = z.object({
  blocks: z.array(grammarBlockSchema),
  chapter_key: z.string(),
  exercises: z.array(grammarPublicExerciseSchema),
  key: z.string(),
  kind: z.enum(GRAMMAR_SECTION_KINDS),
  minutes: z.number().int(),
  name: z.string(),
  number: z.number().int().positive(),
  summary: z.string(),
  title: z.string(),
})

// ========================================================
// GET /api/grammar/tests/:chapter_key - 章末テストの問題
// ========================================================

/**
 * 章末テストの問題のパスパラメータスキーマ
 */
export const getGrammarTestPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

/**
 * 章末テストの問題のレスポンススキーマ
 */
export const getGrammarTestResponseSchema = z.object({
  chapter_key: z.string(),
  exercises: z.array(grammarPublicExerciseSchema),
  key: z.string(),
  minutes: z.number().int(),
  title: z.string(),
})

// ========================================================
// web の章のトップ（/grammar/:chapter_key）- api のエンドポイントは無い
// ========================================================

/**
 * 章のトップの URL のパスパラメータスキーマ。章の中身は目次（GET /api/grammar）から取るので、api はこのパラメータを受けない
 */
export const getGrammarChapterPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

export type GrammarRun = z.infer<typeof grammarRunSchema>
export type GrammarExample = z.infer<typeof grammarExampleSchema>
export type GrammarFigure = z.infer<typeof grammarFigureSchema>
export type GrammarSentenceDiagram = Extract<GrammarFigure, { kind: "sentence_diagram" }>
export type GrammarSentenceDiagramSegment = GrammarSentenceDiagram["segments"][number]
export type GrammarBlock = z.infer<typeof grammarBlockSchema>
export type GrammarNoteBlock = Extract<GrammarBlock, { type: "note" }>
export type GrammarPublicExercise = z.infer<typeof grammarPublicExerciseSchema>
export type GrammarSectionSummary = z.infer<typeof grammarSectionSummarySchema>
export type GrammarTestSummary = z.infer<typeof grammarTestSummarySchema>
export type GrammarChapter = z.infer<typeof grammarChapterSchema>
export type GetGrammarCatalogResponse = z.infer<typeof getGrammarCatalogResponseSchema>
export type GetGrammarChapterPathParam = z.infer<typeof getGrammarChapterPathParamSchema>
export type GetGrammarSectionPathParam = z.infer<typeof getGrammarSectionPathParamSchema>
export type GetGrammarSectionResponse = z.infer<typeof getGrammarSectionResponseSchema>
export type GetGrammarTestPathParam = z.infer<typeof getGrammarTestPathParamSchema>
export type GetGrammarTestResponse = z.infer<typeof getGrammarTestResponseSchema>

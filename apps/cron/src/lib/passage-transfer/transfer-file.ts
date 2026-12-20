import { z } from "zod"

import {
  ALLOWED_LICENSES,
  isPassageDifficulty,
  PASSAGE_BLOCK_TYPES,
  type Passage,
  QUESTION_TYPES,
  SOURCE_FETCH_TYPES,
  SOURCE_KINDS,
  type SourceFetchType,
  type SourceLicense,
  TAG_COLORS,
} from "@repo/domain"

/**
 * 移す JSON の形の版。形を変えたら上げ、古い版のファイルは取り込まない
 */
export const PASSAGE_TRANSFER_FORMAT_VERSION = 1

/**
 * JSON の日時（ISO 8601 の文字列）。読むと Date になり、JSON.stringify で同じ形の文字列に戻る
 */
const dateTimeSchema = z.string().datetime().transform((value) => new Date(value))

/**
 * タグの名前の上限の長さ（`tags` テーブルの `tags_name_check` と同じ）
 */
const MAX_TAG_NAME_LENGTH = 30

/**
 * 名前は `tags` テーブルの `tags_name_check` と同じ条件（前後の空白なし・1〜30 文字・カンマなし）。書き込みの途中ではなく、計画を出す前に弾くため
 */
const transferTagSchema = z.object({
  color: z.enum(TAG_COLORS),
  name: z
    .string()
    .min(1)
    .max(MAX_TAG_NAME_LENGTH)
    .refine((name) => name === name.trim(), "tag name must not start or end with spaces")
    .refine((name) => !name.includes(","), "tag name must not contain a comma"),
}).strict()

const transferBlockSchema = z.object({
  lang: z.string().optional(),
  text: z.string(),
  translationJa: z.string().optional(),
  type: z.enum(PASSAGE_BLOCK_TYPES),
}).strict()

const transferGlossaryEntrySchema = z.object({
  blockIndex: z.number().int().nonnegative(),
  endOffset: z.number().int().positive(),
  lemma: z.string(),
  meaningJa: z.string(),
  noteJa: z.string().nullable(),
  partOfSpeech: z.string().nullable(),
  startOffset: z.number().int().nonnegative(),
  surface: z.string(),
}).strict()

const transferQuestionSchema = z.object({
  choices: z.array(z.string()),
  choicesJa: z.array(z.string()).nullable(),
  correctChoiceIndex: z.number().int().nonnegative(),
  evidenceBlockIndex: z.number().int().nonnegative(),
  evidenceQuote: z.string(),
  explanationJa: z.string(),
  orderIndex: z.number().int(),
  prompt: z.string(),
  promptJa: z.string().nullable(),
  /**
   * vocabulary の設問の対象。同じ問題の glossary の配列の位置（DB の id は移す先で変わるため）
   */
  targetGlossaryIndex: z.number().int().nonnegative().nullable(),
  type: z.enum(QUESTION_TYPES),
  verificationChoiceIndex: z.number().int().nonnegative().nullable(),
}).strict()

const transferPassageSchema = z
  .object({
    attentionReasons: z.array(z.string()),
    blocks: z.array(transferBlockSchema).min(1),
    contentHash: z.string().min(1),
    difficulty: z.number().refine(isPassageDifficulty, "difficulty must be 1, 2 or 3"),
    document: z.object({
      path: z.string().min(1),
      title: z.string().nullable(),
    }).strict(),
    generatedAt: dateTimeSchema.nullable(),
    generationModel: z.string().nullable(),
    generationPromptVersion: z.string().nullable(),
    glossary: z.array(transferGlossaryEntrySchema),
    needsAttention: z.boolean(),
    publishedAt: dateTimeSchema,
    questions: z.array(transferQuestionSchema).min(1),
    reviewedAt: dateTimeSchema.nullable(),
    sourceCommitSha: z.string().nullable(),
    sourcePath: z.string().min(1),
    sourceRetrievedAt: dateTimeSchema,
    timeLimitSeconds: z.number().int().positive(),
    title: z.string().min(1),
    wordCount: z.number().int().nonnegative(),
  })
  .strict()
  .superRefine((passage, ctx) => {
    passage.questions.forEach((question, index) => {
      if (question.targetGlossaryIndex !== null && question.targetGlossaryIndex >= passage.glossary.length) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "targetGlossaryIndex is out of the glossary range",
          path: ["questions", index, "targetGlossaryIndex"],
        })
      }
    })
  })

/**
 * ソースの列（収集の状態と有効・無効を除く）とタグ。ライセンスは公開してよいもの（ALLOWED_LICENSES）だけを受け付ける
 */
const transferSourceSchema = z.object({
  branch: z.string().nullable(),
  contentSelector: z.string().nullable(),
  excludeGlobs: z.array(z.string()),
  excludeSelectors: z.array(z.string()),
  fetchType: z.enum(SOURCE_FETCH_TYPES),
  includeGlobs: z.array(z.string()),
  kind: z.enum(SOURCE_KINDS),
  licenseSpdx: z.enum(ALLOWED_LICENSES),
  licenseUrl: z.string().min(1),
  name: z.string().min(1),
  publicUrlStripPrefix: z.string().nullable(),
  publicUrlTemplate: z.string().nullable(),
  repository: z.string().nullable(),
  siteUrl: z.string().nullable(),
  tags: z.array(transferTagSchema),
}).strict()

const transferSourceWithPassagesSchema = transferSourceSchema
  .extend({ passages: z.array(transferPassageSchema).min(1) })
  .superRefine((source, ctx) => {
    if (source.fetchType === "github_repository" && (source.repository === null || source.branch === null)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "github_repository needs repository and branch", path: ["repository"] })
    }
    if (source.fetchType === "website" && source.siteUrl === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "website needs siteUrl", path: ["siteUrl"] })
    }
  })

/**
 * export:passages が書き出し、import:passages が読む JSON。公開中の問題を、ソースごとに設問・用語集・取得文書と一緒に持つ。
 * 挑戦・ユーザーの行と読み上げの音声は持たない。
 * どの object も知らないキーがあれば読まない（.strict()）。黙って捨てると、移す先では項目が欠け、比べるたびに違うとして置き換え続けるため
 */
export const passageTransferFileSchema = z.object({
  exportedAt: dateTimeSchema,
  formatVersion: z.literal(PASSAGE_TRANSFER_FORMAT_VERSION),
  sources: z.array(transferSourceWithPassagesSchema),
}).strict()

export type PassageTransferFile = z.output<typeof passageTransferFileSchema>

export type TransferSourceWithPassages = PassageTransferFile["sources"][number]

export type TransferSource = Omit<TransferSourceWithPassages, "passages">

export type TransferPassage = TransferSourceWithPassages["passages"][number]

export type TransferTag = TransferSource["tags"][number]

/**
 * DB にあるソース。移す元では個人の学習用のライセンスもありうる
 */
export type StoredTransferSource = Omit<TransferSource, "licenseSpdx"> & { id: number; licenseSpdx: SourceLicense }

/**
 * DB にある公開中の問題を、移す JSON と同じ形で読んだもの
 */
export type StoredTransferPassage = {
  id: number
  passage: TransferPassage
  source: StoredTransferSource
}

/**
 * 移す先にある、移す問題と `content_hash` カラムが同じ問題
 */
export type ExistingTransferPassage = Pick<Passage, "id" | "contentHash" | "publishedAt" | "status"> & {
  /**
   * 挑戦（`reading_attempts` テーブルの行）が 1 件でもある
   */
  hasAttempts: boolean
  /**
   * 公開中なら、移す JSON と同じ形の中身とソース。公開中でなければ null
   */
  published: Omit<StoredTransferPassage, "id"> | null
}

/**
 * ソースを取得元（GitHub は repository、サイトは site_url）で指す文字列（`github:owner/name`・`website:https://...`）を作る
 */
export const buildSourceOrigin = (source: { fetchType: SourceFetchType; repository: string | null; siteUrl: string | null }): string =>
  source.fetchType === "github_repository" ? `github:${source.repository ?? ""}` : `website:${source.siteUrl ?? ""}`

/**
 * JSON を移す JSON の形として検査する。形が違えば、最初の 5 件の問題の場所と理由を並べて throw する
 */
export const parsePassageTransferFile = (json: unknown): PassageTransferFile => {
  const result = passageTransferFileSchema.safeParse(json)
  if (result.success) return result.data
  const issues = result.error.issues.slice(0, 5).map((issue) => `${issue.path.join(".")}: ${issue.message}`)
  throw new Error(`invalid passage transfer file:\n${issues.join("\n")}`)
}

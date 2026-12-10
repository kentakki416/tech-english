import type { CHUNK_REJECT_REASONS, PASSAGE_BLOCK_TYPES, PASSAGE_DIFFICULTIES, PASSAGE_STATUSES } from "../const/passage"

export type PassageStatus = (typeof PASSAGE_STATUSES)[number]

export type PassageDifficulty = (typeof PASSAGE_DIFFICULTIES)[number]

export type PassageBlockType = (typeof PASSAGE_BLOCK_TYPES)[number]

export type ChunkRejectReason = (typeof CHUNK_REJECT_REASONS)[number]

/**
 * 本文の 1 ブロック。本文はこの配列として passages.blocks（jsonb）に入る
 */
export type PassageBlock = {
  /**
   * code のみ。シンタックスハイライトの言語
   */
  lang?: string
  /**
   * 本文。インラインコードはバッククォートで囲んだまま保持する
   */
  text: string
  /**
   * code 以外。生成で埋める
   */
  translationJa?: string
  type: PassageBlockType
}

/**
 * 本文候補 / 問題。状態（status）で収集から公開までを表す
 */
export type Passage = {
  id: number
  attentionReasons: string[]
  blocks: PassageBlock[]
  /**
   * 本文の正規化テキストの SHA-256（重複の排除に使う）
   */
  contentHash: string
  difficulty: PassageDifficulty | null
  generatedAt: Date | null
  generationAttemptCount: number
  generationError: string | null
  generationModel: string | null
  /**
   * 生成を優先した時刻（URL から取り込んだとき）。生成タスクはこの値がある本文候補を古い順に先に取る。生成した後も残す
   */
  generationPrioritizedAt: Date | null
  generationPromptVersion: string | null
  generationStartedAt: Date | null
  needsAttention: boolean
  publishedAt: Date | null
  rejectReason: string | null
  reviewedAt: Date | null
  /**
   * 取得時のコミット。GitHub のみ
   */
  sourceCommitSha: string | null
  sourceDocumentId: number
  /**
   * 取得時のファイルパス or URL のパス
   */
  sourcePath: string
  sourceRetrievedAt: Date
  status: PassageStatus
  timeLimitSeconds: number | null
  title: string
  wordCount: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 文書を見出し単位に切り分けた塊。rejectReasons が空なら本文候補
 */
export type PassageChunk = Pick<Passage, "blocks" | "contentHash" | "title" | "wordCount"> & { rejectReasons: ChunkRejectReason[] }

export type ExtractedSentence = {
  /**
   * カードに出す範囲（前後の … を除く）の、ブロックの本文上の位置 [blockStartOffset, blockEndOffset)
   */
  blockEndOffset: number
  blockStartOffset: number
  /**
   * highlightStart / highlightEnd は text の中での単語の位置 [start, end)
   */
  highlightEnd: number
  highlightStart: number
  text: string
}

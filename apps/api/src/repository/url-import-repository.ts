import type { Passage, SourceDocument } from "@repo/domain"

import type { TransactionContext } from "./transaction"

export type ImportPassage = Pick<Passage, "contentHash" | "generatedAt" | "id" | "status" | "title">

export type FetchedDocumentInput = Pick<SourceDocument, "path" | "sourceId"> & {
  contentHash: string
  extractionVersion: string
  fetchedAt: Date
  title: string
}

/**
 * 挿入する本文候補（collected）
 */
export type CandidateInput = Pick<
  Passage,
  "blocks" | "contentHash" | "generationPrioritizedAt" | "sourceDocumentId" | "sourcePath" | "sourceRetrievedAt" | "title" | "wordCount"
>

export interface UrlImportRepository {
  /**
   * (sourceId, path) の文書から切り出した本文候補を、状態を問わずに返す。文書が無ければ空
   */
  findDocumentPassages(input: { path: string; sourceId: number }, tx?: TransactionContext): Promise<ImportPassage[]>
  /**
   * content_hash が contentHashes のどれかに当たる本文候補を、文書・状態を問わずに返す。contentHashes が空なら空
   */
  findPassagesByContentHashes(contentHashes: string[], tx?: TransactionContext): Promise<ImportPassage[]>
  /**
   * 本文候補を入れ、入れた行の id を返す。content_hash が同じ行が既にあれば、その候補は飛ばす
   */
  insertCandidates(inputs: CandidateInput[], tx: TransactionContext): Promise<number[]>
  /**
   * collected で content_hash が contentHashes に入る本文候補の generation_prioritized_at（生成を優先した時刻）を、まだ無ければ now にし、
   * その本文候補の id・content_hash・タイトルを返す（文書で絞らない。すでにあれば時刻を変えない）
   */
  prioritizeCollected(
    input: { contentHashes: string[]; now: Date },
    tx: TransactionContext,
  ): Promise<Pick<Passage, "contentHash" | "id" | "title">[]>
  /**
   * 文書の collected のうち、content_hash が keepContentHashes に無いものを reason で却下して件数を返す。
   * keepContentHashes が空なら文書の collected をすべて却下する
   */
  rejectCollected(input: { keepContentHashes: string[]; reason: string; sourceDocumentId: number }, tx: TransactionContext): Promise<number>
  /**
   * (sourceId, path) で文書を作るか、取得の結果の列を更新し（GitHub の列は null にする）、文書の id を返す
   */
  upsertFetchedDocument(input: FetchedDocumentInput, tx: TransactionContext): Promise<{ id: number }>
}

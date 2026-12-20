import { isDeepStrictEqual } from "node:util"

import {
  buildSourceOrigin,
  type ExistingTransferPassage,
  type PassageTransferFile,
  type StoredTransferSource,
  type TransferPassage,
  type TransferSource,
  type TransferTag,
} from "./transfer-file"

/**
 * - insert: 移す先に無いので足す
 * - update: 取得元が同じソースがあり、列が違うので書き換える
 * - unchanged: 取得元が同じソースがあり、列も同じ
 */
export type SourceImportAction = "insert" | "unchanged" | "update"

/**
 * - insert: `content_hash` カラムが同じ問題が無いので、公開中として足す
 * - replace: 同じ問題があり、中身・状態・ソースのどれかが違い、挑戦が無いので、中身を置き換えて公開し直す
 * - skip: 同じ問題があり、中身などが違うが、挑戦があるので置き換えない（答えの記録が設問を指すため）
 * - unchanged: 同じ問題が公開中で、中身もソースも同じ
 */
export type PassageImportAction = "insert" | "replace" | "skip" | "unchanged"

export type PassageImportStep = {
  action: PassageImportAction
  /**
   * 移す先の同じ問題の id。insert は null
   */
  existingId: number | null
  passage: TransferPassage
}

export type SourceImportStep = {
  action: SourceImportAction
  /**
   * 移す先の同じソースの id。insert は null
   */
  existingId: number | null
  /**
   * このソースにまだ付いていないタグの名前
   */
  newTagNames: string[]
  passages: PassageImportStep[]
  source: TransferSource
}

export type PassageImportPlan = {
  /**
   * 移す先に無いタグ（大文字・小文字を区別せずに比べる）
   */
  newTags: TransferTag[]
  sources: SourceImportStep[]
}

/**
 * 移す先の今の中身（移す JSON の取得元・タグの名前・`content_hash` カラムで探したもの）
 */
export type ImportTargetState = {
  passages: ExistingTransferPassage[]
  sources: StoredTransferSource[]
  tagNames: string[]
}

/**
 * 問題の中身から公開日時を除いたものを返す
 */
const omitPublishedAt = ({ publishedAt, ...passage }: TransferPassage): Omit<TransferPassage, "publishedAt"> => passage

/**
 * 移す先の問題が、移す問題と同じ（公開中で、ソースと公開日時の他の中身が同じ）かを判定する
 */
const isSamePassage = (existing: ExistingTransferPassage, passage: TransferPassage, sourceOrigin: string): boolean => {
  if (existing.published === null || buildSourceOrigin(existing.published.source) !== sourceOrigin) return false
  /**
   * 置き換えると公開日時を今にするので、公開日時は比べない（比べると、置き換えた後に流すたびに置き換え直す）
   */
  return isDeepStrictEqual(omitPublishedAt(existing.published.passage), omitPublishedAt(passage))
}

/**
 * 移す問題 1 件を、移す先の同じ問題（`content_hash` カラムが同じもの）と比べて、足す・置き換える・飛ばす・そのままのどれにするかを決める
 */
const planPassage = (passage: TransferPassage, existing: ExistingTransferPassage | undefined, sourceOrigin: string): PassageImportStep => {
  if (existing === undefined) return { action: "insert", existingId: null, passage }
  if (isSamePassage(existing, passage, sourceOrigin)) return { action: "unchanged", existingId: existing.id, passage }
  return { action: existing.hasAttempts ? "skip" : "replace", existingId: existing.id, passage }
}

/**
 * 移す JSON を移す先の今の中身と比べ、ソース・タグ・問題をそれぞれどう書くかを決める。
 * ソースは取得元で、タグは名前（大文字・小文字を区別しない）で、問題は `content_hash` カラムで同じものを探す
 */
export const planPassageImport = (file: PassageTransferFile, target: ImportTargetState): PassageImportPlan => {
  const storedSourceByOrigin = new Map(target.sources.map((source) => [buildSourceOrigin(source), source]))
  const existingPassageByHash = new Map(target.passages.map((existing) => [existing.contentHash, existing]))
  const knownTagNames = new Set(target.tagNames.map((name) => name.toLowerCase()))

  const newTags: TransferTag[] = []
  const sources = file.sources.map(({ passages, ...source }): SourceImportStep => {
    for (const tag of source.tags) {
      if (knownTagNames.has(tag.name.toLowerCase())) continue
      knownTagNames.add(tag.name.toLowerCase())
      newTags.push(tag)
    }

    const origin = buildSourceOrigin(source)
    const passageSteps = passages.map((passage) => planPassage(passage, existingPassageByHash.get(passage.contentHash), origin))
    const storedSource = storedSourceByOrigin.get(origin)
    if (storedSource === undefined) {
      return { action: "insert", existingId: null, newTagNames: source.tags.map((tag) => tag.name), passages: passageSteps, source }
    }

    const { id, tags: storedTags, ...storedColumns } = storedSource
    const { tags, ...columns } = source
    const linkedTagNames = new Set(storedTags.map((tag) => tag.name.toLowerCase()))
    return {
      action: isDeepStrictEqual(storedColumns, columns) ? "unchanged" : "update",
      existingId: id,
      newTagNames: tags.filter((tag) => !linkedTagNames.has(tag.name.toLowerCase())).map((tag) => tag.name),
      passages: passageSteps,
      source,
    }
  })
  return { newTags, sources }
}

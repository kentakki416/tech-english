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
 * - insert: 移す先に無いので、無効のまま足してタグを付ける
 * - differs: 取得元が同じソースがあり、列かタグが違う。移す先の admin が持ち主なので書かない
 * - unchanged: 取得元が同じソースがあり、列もタグも同じ
 */
export type SourceImportAction = "differs" | "insert" | "unchanged"

/**
 * - insert: `content_hash` カラムが同じ問題が無いので、公開中として足す
 * - replace: 同じ問題があり、公開中でないか中身・ソースが違い、挑戦が無いので、中身を置き換えて公開し直す
 * - skip: 同じ問題があり、中身などが違うが、挑戦があるか移す先で公開をやめたので書かない
 * - unchanged: 同じ問題が公開中で、中身もソースも同じ
 */
export type PassageImportAction = "insert" | "replace" | "skip" | "unchanged"

/**
 * 問題を置き換える（replace）・飛ばす（skip）理由
 * - content_differs: 移す先で公開中で、中身が違う
 * - not_published: 移す先で公開中でない（公開したことが無い）
 * - source_differs: 移す先で別のソースの問題として公開中
 * - has_attempts: 挑戦がある（答えの記録が設問を指すので置き換えない）
 * - unpublished_in_target: 移す先で公開をやめた（公開日時があり、公開中でない）
 */
export type PassageImportReason = "content_differs" | "has_attempts" | "not_published" | "source_differs" | "unpublished_in_target"

export type PassageImportStep = {
  action: PassageImportAction
  /**
   * 移す先の同じ問題の id。insert は null
   */
  existingId: number | null
  passage: TransferPassage
  /**
   * replace・skip の理由。insert・unchanged は null
   */
  reason: PassageImportReason | null
}

export type SourceImportStep = {
  action: SourceImportAction
  /**
   * 移す先の同じソースと値が違う項目の名前（列の名前と `tags`）。differs のときだけ空でない
   */
  differingFields: string[]
  /**
   * 移す先の同じソースの id。insert は null
   */
  existingId: number | null
  passages: PassageImportStep[]
  source: TransferSource
}

export type PassageImportPlan = {
  /**
   * 足すソースに付けるタグのうち、移す先に無いもの（大文字・小文字を区別せずに比べる）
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
 * 移す先の問題が移す問題とどう違うかを返す。公開中で、ソースと公開日時の他の中身が同じなら null
 */
const findPassageDifference = (
  existing: ExistingTransferPassage,
  passage: TransferPassage,
  sourceOrigin: string,
): "content_differs" | "not_published" | "source_differs" | null => {
  if (existing.published === null) return "not_published"
  if (buildSourceOrigin(existing.published.source) !== sourceOrigin) return "source_differs"
  /**
   * 置き換えると公開日時を今にするので、公開日時は比べない（比べると、置き換えた後に流すたびに置き換え直す）
   */
  return isDeepStrictEqual(omitPublishedAt(existing.published.passage), omitPublishedAt(passage)) ? null : "content_differs"
}

/**
 * 移す問題 1 件を、移す先の同じ問題（`content_hash` カラムが同じもの）と比べて、足す・置き換える・飛ばす・そのままのどれにするかと、その理由を決める
 */
const planPassage = (passage: TransferPassage, existing: ExistingTransferPassage | undefined, sourceOrigin: string): PassageImportStep => {
  if (existing === undefined) return { action: "insert", existingId: null, passage, reason: null }
  const difference = findPassageDifference(existing, passage, sourceOrigin)
  if (difference === null) return { action: "unchanged", existingId: existing.id, passage, reason: null }
  /**
   * 公開をやめたのは移す先の判断なので、中身が違っても公開し直さない
   */
  if (existing.status !== "published" && existing.publishedAt !== null) {
    return { action: "skip", existingId: existing.id, passage, reason: "unpublished_in_target" }
  }
  if (existing.hasAttempts) return { action: "skip", existingId: existing.id, passage, reason: "has_attempts" }
  return { action: "replace", existingId: existing.id, passage, reason: difference }
}

/**
 * タグの名前の集まりを、大文字・小文字と並びを無視して比べられる文字列にする（名前はカンマを含まないので、カンマでつなぐ）
 */
const buildTagNameSetKey = (tagList: TransferTag[]): string =>
  tagList.map((tag) => tag.name.toLowerCase()).sort().join(",")

/**
 * 移す先のソースと移すソースで値が違う項目の名前を、列（JSON の順）・`tags` の順に返す
 */
const findDifferingSourceFields = (storedSource: StoredTransferSource, source: TransferSource): string[] => {
  const { id, tags: storedTags, ...storedColumns } = storedSource
  const { tags, ...columns } = source
  const columnNames = Object.keys(columns) as Array<keyof typeof columns>
  const differingColumns: string[] = columnNames.filter((name) => !isDeepStrictEqual(storedColumns[name], columns[name]))
  return buildTagNameSetKey(storedTags) === buildTagNameSetKey(tags) ? differingColumns : [...differingColumns, "tags"]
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
    const origin = buildSourceOrigin(source)
    const passageSteps = passages.map((passage) => planPassage(passage, existingPassageByHash.get(passage.contentHash), origin))
    const storedSource = storedSourceByOrigin.get(origin)
    if (storedSource !== undefined) {
      const differingFields = findDifferingSourceFields(storedSource, source)
      return {
        action: differingFields.length > 0 ? "differs" : "unchanged",
        differingFields,
        existingId: storedSource.id,
        passages: passageSteps,
        source,
      }
    }

    for (const tag of source.tags) {
      if (knownTagNames.has(tag.name.toLowerCase())) continue
      knownTagNames.add(tag.name.toLowerCase())
      newTags.push(tag)
    }
    return { action: "insert", differingFields: [], existingId: null, passages: passageSteps, source }
  })
  return { newTags, sources }
}

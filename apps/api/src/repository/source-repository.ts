import type { GitHubRepositorySource, PassageStatus, Source, Tag, WebsiteSource } from "@repo/domain"

import type { ReadOptions } from "./read-options"

type SourceEditableInputBase = Pick<Source, "excludeGlobs" | "includeGlobs" | "name"> & {
  /**
   * 付けるタグの id（重複なし）
   */
  tagIds: number[]
}

type SourceCreateInputBase = SourceEditableInputBase & Pick<Source, "isEnabled" | "kind" | "licenseUrl">

/**
 * tags は名前の順
 */
export type SourceWithTags = Source & { tags: Tag[] }

/**
 * 取得方法（fetchType）ごとに書く列が違う
 */
export type SourceCreateInput =
  | (SourceCreateInputBase & Pick<GitHubRepositorySource, "branch" | "fetchType" | "licenseSpdx" | "repository">)
  | (SourceCreateInputBase & Pick<WebsiteSource, "contentSelector" | "excludeSelectors" | "fetchType" | "licenseSpdx" | "siteUrl">)

/**
 * 取得方法（fetchType）ごとに書く列が違い、取得元・種別・GitHub のライセンスは登録で決まるので含まない。
 * サイトは常に無効なので isEnabled も含まない
 */
export type SourceUpdateInput =
  | (SourceEditableInputBase & Pick<GitHubRepositorySource, "fetchType" | "isEnabled">)
  | (SourceEditableInputBase & Pick<WebsiteSource, "contentSelector" | "excludeSelectors" | "fetchType" | "licenseSpdx" | "licenseUrl">)

/**
 * ソース × 本文候補の状態ごとの件数。件数が 0 の組み合わせは行が無い
 */
export type PassageCountRow = { count: number; sourceId: number; status: PassageStatus }

/**
 * 登録の結果。duplicate は `repository`・`site_url` カラムの unique 制約に、missing_tags は `source_tags` テーブルの外部キーに違反したとき
 */
export type SourceCreateResult =
  | { kind: "duplicate" }
  | { kind: "missing_tags" }
  | { kind: "saved"; source: SourceWithTags }

/**
 * 編集の結果。編集は取得元を変えないので、unique 制約の違反（duplicate）は起きない
 */
export type SourceUpdateResult = Exclude<SourceCreateResult, { kind: "duplicate" }>

export type SourceUpdateOptions = {
  /**
   * true なら `last_collected_commit_sha` カラムを null に戻す
   */
  shouldResetCollectedCommit: boolean
}

export type SourceDeleteResult =
  | { kind: "collecting" }
  | { deletedAttemptCount: number; deletedPassageCount: number; kind: "deleted" }
  | { kind: "not_found" }

export interface SourceRepository {
  /**
   * ソースごと・問題の状態ごとの問題の件数を返す。sourceId を省略すると全ソース分
   */
  countPassagesBySource(sourceId?: number, options?: ReadOptions): Promise<PassageCountRow[]>
  /**
   * ソースと source_tags（input.tagIds）を 1 トランザクションで作り、作ったソースをタグ付きで返す。
   * 取得元の重複・タグの消失は throw せず、duplicate・missing_tags で返す
   */
  create(input: SourceCreateInput): Promise<SourceCreateResult>
  /**
   * ソースを、挑戦記録・問題（状態を問わない）・文書ごと消し、消した挑戦記録と問題の件数を返す。収集中かの判定と削除は 1 トランザクションで行い、
   * 収集中なら何も消さずに collecting、ソースが無ければ not_found を返す
   */
  deleteWithContent(id: number): Promise<SourceDeleteResult>
  /**
   * すべてのソースをタグ付きで id の昇順に返す
   */
  findAll(options?: ReadOptions): Promise<SourceWithTags[]>
  /**
   * ソースをタグ付きで返す。無ければ null
   */
  findById(id: number, options?: ReadOptions): Promise<SourceWithTags | null>
  /**
   * GitHub のリポジトリ（repository カラム）が一致するソースを、タグを読まずに返す。無ければ null
   */
  findByRepository(repository: string): Promise<Source | null>
  /**
   * サイトの URL（site_url カラム）が一致するソースを、タグを読まずに返す。無ければ null
   */
  findBySiteUrl(siteUrl: string): Promise<Source | null>
  /**
   * input の列（取得方法ごとの、編集で変えられる列）と options の収集の状態を書き、このソースの source_tags を input.tagIds に付け替えるのを、
   * 1 トランザクションで行う。タグが消されていれば missing_tags を返し、対象が無い（id が無い・取得方法が違う）ときは throw する
   */
  update(id: number, input: SourceUpdateInput, options: SourceUpdateOptions): Promise<SourceUpdateResult>
}

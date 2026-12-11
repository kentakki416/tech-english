import { and, DrizzleClient, eq, isNull, sources } from "@repo/db"
import { isAllowedLicense, type Source } from "@repo/domain"

import type { MarkCollectedInput, SourceRepository } from "../source-repository"

type SourceRow = typeof sources.$inferSelect

export class DrizzleSourceRepository implements SourceRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * `sources` テーブルからソースを ID で読み、取得方法ごとの domain の Source に変えて返す。無ければ null
   */
  public async findById(id: number): Promise<Source | null> {
    const [row] = await this._db.select().from(sources).where(eq(sources.id, id))
    return row ? this._convertRowToSource(row) : null
  }

  /**
   * `sources` テーブルの `last_collected_at` カラムを書き、行を更新できたら true を返す。commit SHA を渡したときは、
   * `last_collected_commit_sha` カラムが収集を始めたときの値（null は IS NULL で比べる）のままのときだけ、commit SHA と抽出の版も一緒に書く
   */
  public async markCollected(id: number, input: MarkCollectedInput): Promise<boolean> {
    const commit = input.lastCollectedCommit
    const sourceIdCondition = eq(sources.id, id)
    const updateResult = await this._db
      .update(sources)
      .set({
        lastCollectedAt: input.lastCollectedAt,
        ...(commit === undefined
          ? {}
          : { lastCollectedCommitSha: commit.nextSha, lastCollectedExtractionVersion: commit.extractionVersion }),
      })
      .where(commit === undefined
        ? sourceIdCondition
        : and(
          sourceIdCondition,
          commit.expectedSha === null
            ? isNull(sources.lastCollectedCommitSha)
            : eq(sources.lastCollectedCommitSha, commit.expectedSha),
        ))
    return (updateResult.rowCount ?? 0) > 0
  }

  /**
   * `sources` テーブルの行を、取得方法（`fetch_type` カラム）ごとの domain の Source に変える。
   * 取得方法の必須の列が null か、GitHub リポジトリのライセンスが許可したものでなければ throw する
   */
  private _convertRowToSource(row: SourceRow): Source {
    const commonSourceFields = {
      id: row.id,
      excludeGlobs: row.excludeGlobs,
      includeGlobs: row.includeGlobs,
      isEnabled: row.isEnabled,
      kind: row.kind,
      lastCollectedAt: row.lastCollectedAt,
      licenseUrl: row.licenseUrl,
      name: row.name,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
    if (row.fetchType === "github_repository") {
      const licenseSpdx = row.licenseSpdx
      /**
       * 取得方法ごとの必須列は CHECK 制約で保証しているが、念のため検証する（下のサイトの検証も同じ）
       */
      if (row.repository === null || row.branch === null || !isAllowedLicense(licenseSpdx)) {
        throw new Error(`Invalid github_repository source: id=${row.id}`)
      }
      return {
        ...commonSourceFields,
        branch: row.branch,
        fetchType: row.fetchType,
        lastCollectedCommitSha: row.lastCollectedCommitSha,
        lastCollectedExtractionVersion: row.lastCollectedExtractionVersion,
        licenseSpdx,
        publicUrlStripPrefix: row.publicUrlStripPrefix,
        publicUrlTemplate: row.publicUrlTemplate,
        repository: row.repository,
      }
    }
    if (row.siteUrl === null) throw new Error(`Invalid website source: id=${row.id}`)
    return {
      ...commonSourceFields,
      contentSelector: row.contentSelector,
      excludeSelectors: row.excludeSelectors,
      fetchType: row.fetchType,
      licenseSpdx: row.licenseSpdx,
      siteUrl: row.siteUrl,
    }
  }
}

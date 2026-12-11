import { and, DrizzleClient, eq, inArray, sourceCollectionRuns } from "@repo/db"

import type {
  SourceCollectionOutcome,
  SourceCollectionRunClaim,
  SourceCollectionRunRepository,
} from "../source-collection-run-repository"

export class DrizzleSourceCollectionRunRepository implements SourceCollectionRunRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  /**
   * `source_collection_runs` テーブルの記録が queued か running なら、running にして `started_at` カラムに now を書き、
   * 記録を指すトークン（runId・sourceId・startedAt）を返す。それ以外の状態か記録が無ければ null
   */
  public async claim(runId: number, now: Date): Promise<SourceCollectionRunClaim | null> {
    const [row] = await this._db
      .update(sourceCollectionRuns)
      .set({ startedAt: now, status: "running" })
      .where(and(eq(sourceCollectionRuns.id, runId), inArray(sourceCollectionRuns.status, ["queued", "running"])))
      .returning({ sourceId: sourceCollectionRuns.sourceId, startedAt: sourceCollectionRuns.startedAt })
    if (!row || row.startedAt === null) return null
    return { runId, sourceId: row.sourceId, startedAt: row.startedAt }
  }

  /**
   * 記録が running のままで `started_at` カラムがトークンの startedAt と同じときだけ、結果（件数と終わり方、または失敗の理由）と
   * `finished_at` カラムを書く。書けたら true
   */
  public async finish(claim: SourceCollectionRunClaim, outcome: SourceCollectionOutcome, now: Date): Promise<boolean> {
    const finishedRunValues = outcome.status === "failed"
      ? { error: outcome.error, finishedAt: now, status: outcome.status }
      : {
        createdPassageCount: outcome.createdPassageCount,
        fetchedDocumentCount: outcome.fetchedDocumentCount,
        finishedAt: now,
        status: outcome.status,
      }
    const rows = await this._db
      .update(sourceCollectionRuns)
      .set(finishedRunValues)
      .where(and(
        eq(sourceCollectionRuns.id, claim.runId),
        eq(sourceCollectionRuns.status, "running"),
        eq(sourceCollectionRuns.startedAt, claim.startedAt),
      ))
      .returning({ id: sourceCollectionRuns.id })
    return rows.length > 0
  }
}

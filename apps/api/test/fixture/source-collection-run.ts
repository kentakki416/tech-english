import { sourceCollectionRuns } from "@repo/db"
import { ACTIVE_SOURCE_COLLECTION_RUN_STATUSES } from "@repo/domain"

import { testDb } from "../controller/setup"

type SourceCollectionRunInsert = typeof sourceCollectionRuns.$inferInsert

const RUN_TIME = new Date("2026-10-22T03:00:00.000Z")

/**
 * ソースの収集の実行の記録（`source_collection_runs` テーブルの行）を入れ、入れた行を返す。
 * CHECK が求める時刻（queued のほかの started_at・終わった記録の finished_at）は、渡されなければ RUN_TIME を入れる
 */
export const insertSourceCollectionRun = async (values: SourceCollectionRunInsert) => {
  const isActive = (ACTIVE_SOURCE_COLLECTION_RUN_STATUSES as readonly string[]).includes(values.status)
  const [row] = await testDb
    .insert(sourceCollectionRuns)
    .values({
      finishedAt: isActive ? null : RUN_TIME,
      startedAt: values.status === "queued" ? null : RUN_TIME,
      ...values,
    })
    .returning()
  return row
}

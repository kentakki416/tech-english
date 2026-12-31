import type { ClickHouseClient } from "@clickhouse/client"

import { CDC_DATABASE, CDC_VIEW_VARIABLES } from "./cdc-view-variables"
import type { ViewDefinition } from "./definition-files"
import type { CdcMode } from "./env"
import { findExistingTables } from "./find-existing-tables"
import { renderViewSql } from "./render-view-sql"

type ApplyViewsParams = {
  cdcMode: Exclude<CdcMode, "none">
  views: ViewDefinition[]
}

/**
 * client の既定の database に CDC の view を全部作り直し（CREATE OR REPLACE VIEW）、元のテーブルが無くて作らなかったテーブルの一覧を返す。
 * materialized_postgresql で元のテーブルが無ければ throw する
 */
export const applyViews = async (client: ClickHouseClient, params: ApplyViewsParams): Promise<string[]> => {
  const existingTables = await findExistingTables(client, CDC_DATABASE, params.views.map((view) => view.table))
  const missingTables = params.views.map((view) => view.table).filter((table) => !existingTables.includes(table))
  // materialized_postgresql は作り直した後に取り込みを待っているので、無いのは異常。clickpipes では ClickPipe の初回の取り込みが終わっていないだけなので、作らずに返す
  if (params.cdcMode === "materialized_postgresql" && missingTables.length > 0) {
    throw new Error(`${missingTables.map((table) => `${CDC_DATABASE}.${table}`).join(", ")} does not exist`)
  }

  // view の列は作った時点で決まるので、毎回作り直して Postgres の列の増減に追いつく。view はデータを持たないので、作り直してもデータは消えない
  for (const view of params.views.filter((view) => existingTables.includes(view.table))) {
    await client.command({ query: renderViewSql(view.sql, CDC_VIEW_VARIABLES[params.cdcMode]) })
  }
  return missingTables
}

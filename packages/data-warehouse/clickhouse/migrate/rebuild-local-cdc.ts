import { setTimeout as sleep } from "node:timers/promises"

import type { ClickHouseClient } from "@clickhouse/client"

import { CDC_DATABASE } from "./cdc-view-variables"
import { findExistingTables } from "./find-existing-tables"
import { isLocalCdcDatabaseOf } from "./local-cdc-database"

type LocalCdcParams = {
  postgres: {
    database: string
    host: string
    password: string
    user: string
  }
  tables: string[]
  timeoutMs: number
}

/**
 * ローカルの CDC（MaterializedPostgreSQL）を database ごと作り直し、全テーブルの取り込みを待つ。
 * 既にある pg_cdc がほかの Postgres を取り込むものなら throw し、対象のテーブルが無ければ消すだけにする
 */
export const rebuildLocalCdc = async (client: ClickHouseClient, params: LocalCdcParams): Promise<void> => {
  const { database, host, password, user } = params.postgres
  // 文字列リテラルに埋め込むので、閉じ引用符とエスケープになる文字を拒否する
  if ([database, host, password, user].some((value) => /['\\]/.test(value))) {
    throw new Error("LOCAL_CDC_POSTGRES_* must not contain a single quote or a backslash")
  }

  // 別のプロジェクトの pg_cdc なら、消す前に止める
  await verifyExistingCdcDatabaseIsOwn(client, params.postgres)
  // MaterializedPostgreSQL は Postgres で列が変わるとそのテーブルの同期を止める。テーブル単位で付け直しても（DETACH PERMANENTLY → ATTACH）、
  // ClickHouse 24.10 では付け直した後の変更が取り込まれなかったので、database ごと作り直す
  await client.command({ query: `DROP DATABASE IF EXISTS ${CDC_DATABASE} SYNC` })
  // 対象が空のまま作ると、MaterializedPostgreSQL は DB の全テーブルを取り込んでしまう
  if (params.tables.length === 0) return

  await client.command({
    query: `CREATE DATABASE ${CDC_DATABASE}
      ENGINE = MaterializedPostgreSQL('${host}', '${database}', '${user}', '${password}')
      SETTINGS materialized_postgresql_tables_list = '${params.tables.join(",")}'`,
  })
  // CREATE DATABASE はすぐに返り、テーブルは後から非同期に現れるので、全部現れるまで待つ
  await waitForCdcTables(client, params.tables, params.timeoutMs)
}

/**
 * ClickHouse に CDC の database（pg_cdc）があるかを判定する
 */
export const hasCdcDatabase = async (client: ClickHouseClient): Promise<boolean> => (
  await findCdcEngineFull(client) !== undefined
)

/**
 * CDC の database（pg_cdc）の engine_full（エンジンと引数）を返す。無ければ undefined
 */
const findCdcEngineFull = async (client: ClickHouseClient): Promise<string | undefined> => {
  const result = await client.query({
    format: "JSONEachRow",
    query: "SELECT engine_full FROM system.databases WHERE name = {name:String}",
    query_params: { name: CDC_DATABASE },
  })
  const rows = await result.json<{ engine_full: string }>()
  return rows[0]?.engine_full
}

/**
 * 既にある pg_cdc が、このプロジェクトの Postgres を取り込むものか確かめ、違えば throw する。pg_cdc が無ければ何もしない
 */
export const verifyExistingCdcDatabaseIsOwn = async (
  client: ClickHouseClient,
  postgres: Pick<LocalCdcParams["postgres"], "database" | "host">,
): Promise<void> => {
  const engineFull = await findCdcEngineFull(client)
  // 同じテンプレートから作った別のプロジェクトの ClickHouse が同じポートで動いていると、そのプロジェクトの pg_cdc が見える
  if (engineFull !== undefined && !isLocalCdcDatabaseOf(engineFull, postgres)) {
    throw new Error(
      `refusing to touch ${CDC_DATABASE}: it does not replicate ${postgres.host}/${postgres.database} (${engineFull}). `
      + "DATA_WAREHOUSE_URL may point to another project's ClickHouse. "
      + `If you changed LOCAL_CDC_POSTGRES_* on purpose, drop it yourself: DROP DATABASE ${CDC_DATABASE}`,
    )
  }
}

/**
 * CDC の対象テーブルが pg_cdc に全部現れるまで、1 秒ごとに確かめて待つ。timeoutMs を過ぎても足りなければ throw する
 */
const waitForCdcTables = async (client: ClickHouseClient, tables: string[], timeoutMs: number): Promise<void> => {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const existingTables = await findExistingTables(client, CDC_DATABASE, tables)
    const missingTables = tables.filter((table) => !existingTables.includes(table))
    if (missingTables.length === 0) return
    if (Date.now() >= deadline) {
      throw new Error(
        `${CDC_DATABASE} tables were not attached within ${timeoutMs / 1000}s: ${missingTables.join(", ")}. `
        + "The tables may not exist in Postgres (run `pnpm --filter api db:migrate` first), "
        + "or Postgres may reject the connection, or the tables may lack a primary key.",
      )
    }
    await sleep(1000)
  }
}

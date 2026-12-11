import type { ClickHouseClient } from "@clickhouse/client"

import { CDC_DATABASE } from "../../../../clickhouse/migrate/cdc-view-variables"

type RecordedCall = {
  kind: "command" | "query"
  query: string
}

type FakeState = {
  /**
   * system.databases の pg_cdc の engine_full。undefined なら pg_cdc は無い
   */
  cdcEngineFull?: string
  existingCdcTables: string[]
  /**
   * system.databases にある、pg_cdc 以外の database
   */
  existingDatabases?: string[]
}

/**
 * migration コマンドが使う query / command だけを持つ ClickHouse client の偽物
 *
 * 実行した SQL を記録し、system.databases / system.tables への問い合わせには state から答える。
 */
export const createFakeClickHouseClient = (state: FakeState) => {
  const calls: RecordedCall[] = []
  const client = {
    /**
     * 実行した command の SQL を記録する
     */
    command: async ({ query }: { query: string }) => {
      calls.push({ kind: "command", query })
    },
    /**
     * 実行した query の SQL を記録し、system.databases は state の pg_cdc と database から、system.tables は state の CDC のテーブルから答える
     */
    query: async ({ query, query_params }: { query: string, query_params?: Record<string, unknown> }) => {
      calls.push({ kind: "query", query })
      /**
       * system.databases への name で絞った問い合わせに、state から答える行を作る
       */
      const findDatabaseRows = () => {
        const name = query_params?.name
        if (name === CDC_DATABASE) return state.cdcEngineFull === undefined ? [] : [{ engine_full: state.cdcEngineFull }]
        return (state.existingDatabases ?? []).filter((database) => database === name).map((database) => ({ name: database }))
      }
      const rows = query.includes("system.databases")
        ? findDatabaseRows()
        : state.existingCdcTables
          .filter((name) => (query_params?.tables as string[] | undefined)?.includes(name) ?? true)
          .map((name) => ({ name }))
      return { json: async () => rows }
    },
  }
  return { calls, client: client as unknown as ClickHouseClient }
}

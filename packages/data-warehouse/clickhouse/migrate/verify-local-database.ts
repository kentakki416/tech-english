import type { ClickHouseClient } from "@clickhouse/client"

/**
 * ローカルの ClickHouse に、migration を流す database が既にあるか確かめ、無ければ throw する
 */
export const verifyLocalDatabaseExists = async (client: ClickHouseClient, database: string): Promise<void> => {
  const result = await client.query({
    format: "JSONEachRow",
    query: "SELECT name FROM system.databases WHERE name = {name:String}",
    query_params: { name: database },
  })
  const rows = await result.json<{ name: string }>()
  // ローカルの ClickHouse は初回の起動時にこの database を作るので、無ければ同じポートの別のプロジェクトの ClickHouse につないでいる可能性が高い
  if (rows.length === 0) {
    throw new Error(
      `database ${database} does not exist on the local ClickHouse. DATA_WAREHOUSE_URL may point to another project's ClickHouse. `
      + "The local ClickHouse creates it on first start (CLICKHOUSE_DB in docker-compose.yaml). "
      + `If you dropped it on purpose, create it yourself: CREATE DATABASE ${database}`,
    )
  }
}

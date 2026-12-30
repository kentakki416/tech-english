import { ClickHouseDataWarehouse, type ClickHouseConfig } from "./clickhouse/clickhouse-data-warehouse"
import { NoopDataWarehouse } from "./noop-data-warehouse"
import type { DataWarehouse } from "./types/data-warehouse"

export type DataWarehouseConfig =
  | ({ type: "clickhouse" } & ClickHouseConfig)
  | { type: "none" }

/**
 * 設定の type に合わせて、ClickHouse に書き込む DataWarehouse か、何も書き込まない DataWarehouse を作る
 */
export const createDataWarehouse = (config: DataWarehouseConfig): DataWarehouse => {
  switch (config.type) {
  case "clickhouse":
    return new ClickHouseDataWarehouse(config)
  case "none":
    return new NoopDataWarehouse()
  }
}

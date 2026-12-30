import { createClient, type ClickHouseClient } from "@clickhouse/client"

import { logger } from "@repo/logger"

import type { DataWarehouse } from "../types/data-warehouse"

export type ClickHouseConfig = {
  database: string
  password: string
  url: string
  username: string
}

export class ClickHouseDataWarehouse implements DataWarehouse {
  private readonly _client: ClickHouseClient

  /**
   * ClickHouse の client を作る。INSERT は async_insert で送って確定を待ってから返し、時刻の文字列は末尾の `Z` や時差も読む
   */
  constructor(config: ClickHouseConfig) {
    this._client = createClient({
      clickhouse_settings: {
        async_insert: 1,
        // `basic` だと、末尾に `Z` や時差の付いた時刻（toISOString の文字列など）を読めずに INSERT が失敗する
        date_time_input_format: "best_effort",
        // 確定を待たないと、ClickHouse で書き込みに失敗しても insertAll が成功で返る
        wait_for_async_insert: 1,
      },
      database: config.database,
      password: config.password,
      url: config.url,
      username: config.username,
    })
  }

  public async insertAll(table: string, rows: Record<string, unknown>[]): Promise<void> {
    if (rows.length === 0) return

    try {
      await this._client.insert({ format: "JSONEachRow", table, values: rows })
    } catch (error) {
      // 失敗した table と行の数を残すため、throw し直す前にログを出す
      logger.error(
        "clickhouse insert failed",
        error instanceof Error ? error : new Error(String(error)),
        { count: rows.length, table },
      )
      throw error
    }
  }

  public async close(): Promise<void> {
    await this._client.close()
  }
}

import type { DataWarehouse } from "@repo/data-warehouse"

import type { EventRepository, EventRow } from "../event-repository"

/**
 * `events` テーブルの定義に破壊的な変更を入れるときに上げる
 */
const SCHEMA_VERSION = 1

const EVENTS_TABLE = "events"

export class DataWarehouseEventRepository implements EventRepository {
  private readonly _dataWarehouse: DataWarehouse

  constructor(dataWarehouse: DataWarehouse) {
    this._dataWarehouse = dataWarehouse
  }

  /**
   * 行動イベントを `events` テーブルの行に変え、受け取った時刻を `received_at` カラムに入れて 1 回の INSERT で書き込む。0 件なら何もしない
   */
  public async insertAll(events: EventRow[]): Promise<void> {
    if (events.length === 0) return

    // `received_at` カラムは、送出側が入れた `occurred_at` カラムと比べて、書き込みまでの遅延や時計のずれを調べるために入れる
    const receivedAt = this._formatClickHouseDateTime(new Date())
    await this._dataWarehouse.insertAll(
      EVENTS_TABLE,
      events.map((event) => ({
        event_id: event.eventId,
        event_name: event.name,
        occurred_at: this._formatClickHouseDateTime(new Date(event.occurredAt)),
        properties: JSON.stringify(event.properties),
        received_at: receivedAt,
        schema_version: SCHEMA_VERSION,
        source: event.source,
        user_id: event.userId,
      })),
    )
  }

  /**
   * Date を、DateTime64(3) のカラムに入れる、末尾に `Z` の付いた UTC の ISO 8601 の文字列に変える
   */
  private _formatClickHouseDateTime(date: Date): string {
    // `Z` を除くと、ClickHouse はサーバーのタイムゾーンの時刻として読み、サーバーが UTC でないと時刻がずれる
    return date.toISOString()
  }
}

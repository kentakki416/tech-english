import type { DataWarehouse } from "@repo/data-warehouse"

import type { EventRow } from "../../src/repository"
import { DataWarehouseEventRepository } from "../../src/repository/data-warehouse"

/**
 * テスト用の行動イベント（api の path_tile_completed）を作る。overrides で項目を上書きする
 */
const buildRow = (overrides: Partial<EventRow> = {}): EventRow => ({
  eventId: "11111111-1111-4111-8111-111111111111",
  name: "path_tile_completed",
  occurredAt: "2026-01-01T12:34:56.789Z",
  properties: { tile_key: "alpha.one" },
  source: "api",
  userId: 42,
  ...overrides,
})

describe("DataWarehouseEventRepository", () => {
  describe("正常系", () => {
    it("events テーブルへ 1 回でまとめて insert する", async () => {
      const insertAll = vi.fn<DataWarehouse["insertAll"]>(async () => undefined)
      const repo = new DataWarehouseEventRepository({ close: vi.fn(), insertAll })

      await repo.insertAll([buildRow(), buildRow({ eventId: "2" })])

      expect(insertAll).toHaveBeenCalledTimes(1)
      expect(insertAll.mock.calls[0]?.[0]).toBe("events")
      expect(insertAll.mock.calls[0]?.[1]).toHaveLength(2)
    })

    it("received_at と schema_version を付与し、properties を JSON 文字列にする", async () => {
      const insertAll = vi.fn<DataWarehouse["insertAll"]>(async () => undefined)
      const repo = new DataWarehouseEventRepository({ close: vi.fn(), insertAll })

      await repo.insertAll([buildRow()])

      const row = insertAll.mock.calls[0]?.[1][0] ?? {}
      expect(row.schema_version).toBe(1)
      expect(row.properties).toBe(JSON.stringify({ tile_key: "alpha.one" }))
      expect(row.received_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
    })

    it("occurred_at を、末尾に Z の付いた UTC の ISO 8601 の文字列にする", async () => {
      const insertAll = vi.fn<DataWarehouse["insertAll"]>(async () => undefined)
      const repo = new DataWarehouseEventRepository({ close: vi.fn(), insertAll })

      await repo.insertAll([buildRow({ occurredAt: "2026-01-01T21:34:56.789+09:00" })])

      expect(insertAll.mock.calls[0]?.[1][0]?.occurred_at).toBe("2026-01-01T12:34:56.789Z")
    })
  })

  describe("異常系", () => {
    it("空配列のとき insertAll を呼ばない", async () => {
      const insertAll = vi.fn<DataWarehouse["insertAll"]>(async () => undefined)
      const repo = new DataWarehouseEventRepository({ close: vi.fn(), insertAll })

      await repo.insertAll([])

      expect(insertAll).not.toHaveBeenCalled()
    })
  })
})

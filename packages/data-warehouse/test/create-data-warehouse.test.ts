import { createClient } from "@clickhouse/client"

import { createDataWarehouse } from "../src"

vi.mock("@clickhouse/client", () => ({
  createClient: vi.fn(() => ({ close: vi.fn(), insert: vi.fn() })),
}))

describe("createDataWarehouse", () => {
  describe("type が clickhouse", () => {
    it("末尾に Z や時差の付いた時刻の文字列も読む設定で、ClickHouse の client を作る", () => {
      createDataWarehouse({ database: "analytics", password: "password", type: "clickhouse", url: "http://localhost:8123", username: "default" })

      expect(createClient).toHaveBeenCalledWith(expect.objectContaining({
        clickhouse_settings: expect.objectContaining({ date_time_input_format: "best_effort" }),
      }))
    })
  })
})

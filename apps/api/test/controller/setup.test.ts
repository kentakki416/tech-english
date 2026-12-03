import { createDrizzleClient, sql } from "@repo/db"

import { resolveTestDbName, resolveTestRedisDb } from "../test-connection"

import { disconnectTestDb, disconnectTestRedis, forTesting, testDb, testRedis } from "./setup"

const { assertConnectedToTestDatabase } = forTesting

/**
 * テスト用でない DB の例として、Postgres が必ず持つ管理用の DB（postgres）に繋ぐ
 */
const createMaintenanceDatabaseClient = () => {
  const url = new URL(process.env.DATABASE_URL ?? "")
  url.pathname = "/postgres"
  return createDrizzleClient({ url: url.toString() })
}

afterAll(async () => {
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("testDb", () => {
  describe("正常系", () => {
    it("TEST_DB_NAME から決めた DB に繋がる", async () => {
      const result = await testDb.execute<{ name: string }>(sql`SELECT current_database() AS name`)

      expect(result.rows[0]?.name).toBe(resolveTestDbName(process.env.TEST_DB_NAME))
    })
  })
})

describe("testRedis", () => {
  describe("正常系", () => {
    it("TEST_REDIS_DB から決めた DB の番号に繋がる", async () => {
      const clientInfo = await testRedis.client("INFO")

      expect(clientInfo).toContain(` db=${resolveTestRedisDb(process.env.TEST_REDIS_DB)} `)
    })
  })
})

describe("assertConnectedToTestDatabase", () => {
  describe("正常系", () => {
    it("名前が _test で終わる DB に繋いでいれば通る", async () => {
      await expect(assertConnectedToTestDatabase(testDb)).resolves.toBeUndefined()
    })
  })

  describe("異常系", () => {
    it("名前が _test で終わらない DB に繋いでいれば throw する", async () => {
      const client = createMaintenanceDatabaseClient()
      try {
        await expect(assertConnectedToTestDatabase(client)).rejects.toThrow()
      } finally {
        await client.$disconnect()
      }
    })
  })
})

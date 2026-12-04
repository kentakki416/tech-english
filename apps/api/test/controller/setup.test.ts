import { sql } from "@repo/db"

import { resolveTestConnection } from "../test-connection"

import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb, testRedis } from "./setup"

/**
 * 守りが壊れていても消えるものが無いよう、テーブルの無い使い捨ての DB に繋ぐ。名前はテストの DB 名から作り、
 * 並行で流すほかの worktree の使い捨ての DB と重ねない。63 バイトを超えると Postgres が切り詰めるので、元の名前を縮める
 */
const buildGuardCheckDatabaseName = (suffix: string): string => {
  const prefix = resolveTestConnection(process.env).dbName.replace(/_test$/, "")
  return `${prefix.slice(0, 63 - suffix.length)}${suffix}`
}

const createGuardCheckDatabase = async (name: string): Promise<void> => {
  await testDb.execute(sql.raw(`DROP DATABASE IF EXISTS "${name}"`))
  await testDb.execute(sql.raw(`CREATE DATABASE "${name}"`))
}

const dropGuardCheckDatabase = async (name: string): Promise<void> => {
  await testDb.execute(sql.raw(`DROP DATABASE IF EXISTS "${name}"`))
}

const importSetupConnectedTo = async (databaseName: string) => {
  /**
   * setup.ts は読み込んだときの env で client を作るので、DB_NAME を差し替えてから読み直す
   */
  vi.stubEnv("DB_NAME", databaseName)
  vi.resetModules()
  try {
    return await import("./setup.js")
  } finally {
    vi.unstubAllEnvs()
  }
}

/**
 * 使い捨ての DB の作成と削除は CI で 3 秒近く掛かったことがあるので、テストの本体から外して長めに待つ
 */
const GUARD_CHECK_DATABASE_HOOK_TIMEOUT_MS = 30_000

const GUARD_CHECK_DATABASE_NAMES = {
  devTestName: buildGuardCheckDatabaseName("_guardcheck_dev_test"),
  notTestName: buildGuardCheckDatabaseName("_guardcheck"),
}

beforeAll(async () => {
  await createGuardCheckDatabase(GUARD_CHECK_DATABASE_NAMES.notTestName)
  await createGuardCheckDatabase(GUARD_CHECK_DATABASE_NAMES.devTestName)
}, GUARD_CHECK_DATABASE_HOOK_TIMEOUT_MS)

afterAll(async () => {
  await dropGuardCheckDatabase(GUARD_CHECK_DATABASE_NAMES.notTestName)
  await dropGuardCheckDatabase(GUARD_CHECK_DATABASE_NAMES.devTestName)
  await disconnectTestDb()
  await disconnectTestRedis()
}, GUARD_CHECK_DATABASE_HOOK_TIMEOUT_MS)

describe("testDb", () => {
  describe("正常系", () => {
    it("TEST_DB_NAME から決めた DB に繋がる", async () => {
      const result = await testDb.execute<{ name: string }>(sql`SELECT current_database() AS name`)

      expect(result.rows[0]?.name).toBe(resolveTestConnection(process.env).dbName)
    })
  })
})

describe("testRedis", () => {
  describe("正常系", () => {
    it("TEST_REDIS_DB から決めた DB の番号に繋がる", async () => {
      const clientInfo = await testRedis.client("INFO")

      expect(clientInfo).toContain(` db=${resolveTestConnection(process.env).redisDb} `)
    })
  })
})

describe("cleanupTestData", () => {
  describe("正常系", () => {
    it("テストの DB に繋いでいれば通る", async () => {
      await expect(cleanupTestData()).resolves.toBeUndefined()
    })
  })

  describe("異常系", () => {
    it.each([
      ["_test で終わらない", GUARD_CHECK_DATABASE_NAMES.notTestName],
      ["_test で終わるが _dev を含む", GUARD_CHECK_DATABASE_NAMES.devTestName],
    ])("名前が %s DB に繋いでいれば throw する", async (_condition, databaseName) => {
      const setup = await importSetupConnectedTo(databaseName)
      try {
        /**
         * DB への接続の失敗では通らないよう、守りが投げる型で確かめる
         */
        await expect(setup.cleanupTestData()).rejects.toBeInstanceOf(setup.forTesting.NotTestDatabaseError)
      } finally {
        await setup.disconnectTestDb()
        await setup.disconnectTestRedis()
      }
    })
  })
})

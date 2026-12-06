import { createTestAdmin, createTestUser } from "./helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "./setup"

const FIXED_NOW = new Date("2026-12-06T00:00:00.000Z")

beforeEach(async () => {
  await cleanupTestData()
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("createTestUser", () => {
  describe("正常系", () => {
    it("同じミリ秒に 2 回呼んでも、メールアドレスが重ならずに 2 人入る", async () => {
      vi.useFakeTimers({ now: FIXED_NOW, toFake: ["Date"] })

      const first = await createTestUser()
      const second = await createTestUser()

      expect(first.user.email).not.toBe(second.user.email)
    })
  })
})

describe("createTestAdmin", () => {
  describe("正常系", () => {
    it("同じミリ秒に 2 回呼んでも、メールアドレスが重ならずに 2 人入る", async () => {
      vi.useFakeTimers({ now: FIXED_NOW, toFake: ["Date"] })

      const first = await createTestAdmin()
      const second = await createTestAdmin()

      expect(first.admin.email).not.toBe(second.admin.email)
    })
  })
})

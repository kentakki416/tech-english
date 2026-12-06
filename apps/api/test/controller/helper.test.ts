import { createTestAdmin, createTestUser } from "./helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "./setup"

beforeEach(async () => {
  await cleanupTestData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("createTestUser", () => {
  it("同じミリ秒に 2 回呼んでも、メールアドレスが重ならずに 2 人入る", async () => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2026-12-06T00:00:00.000Z").getTime())

    const first = await createTestUser()
    const second = await createTestUser()

    expect(first.user.email).not.toBe(second.user.email)
  })
})

describe("createTestAdmin", () => {
  it("同じミリ秒に 2 回呼んでも、メールアドレスが重ならずに 2 人入る", async () => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2026-12-06T00:00:00.000Z").getTime())

    const first = await createTestAdmin()
    const second = await createTestAdmin()

    expect(first.admin.email).not.toBe(second.admin.email)
  })
})

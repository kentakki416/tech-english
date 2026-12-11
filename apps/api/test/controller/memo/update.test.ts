import request from "supertest"

import { memos } from "@repo/db"
import { FakeEventTracker } from "@repo/events"

import { MemoDetailController } from "../../../src/controller/memo/detail"
import { MemoUpdateController } from "../../../src/controller/memo/update"
import { DrizzleMemoRepository } from "../../../src/repository/drizzle/memo-repository"
import { createMemoRouter } from "../../../src/routes/memo-router"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const memoRepository = new DrizzleMemoRepository(testDb)

const app = createTestApp()

app.use("/api/memo", createMemoRouter({
  detail: new MemoDetailController(memoRepository),
  update: new MemoUpdateController(memoRepository, new FakeEventTracker()),
}))
attachUnhandledExceptionHandler(app)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("PUT /api/memo/:id", () => {
  it("200 と更新されたメモを返す", async () => {
    const [memo] = await testDb
      .insert(memos)
      .values({ body: "Old Body", title: "Old Title" })
      .returning()

    const res = await request(app)
      .put(`/api/memo/${memo.id}`)
      .send({ body: "Updated Body", title: "Updated Title" })

    expect(res.status).toBe(200)
    expect(res.body.id).toBe(memo.id)
    expect(res.body.title).toBe("Updated Title")
    expect(res.body.body).toBe("Updated Body")
  })

  it("メモが存在しない場合、404 を返す", async () => {
    const res = await request(app)
      .put("/api/memo/999999")
      .send({ body: "Updated Body", title: "Updated Title" })

    expect(res.status).toBe(404)
    expect(res.body.error).toBeDefined()
  })

  it("無効なID形式の場合、400 を返す", async () => {
    const res = await request(app)
      .put("/api/memo/abc")
      .send({ body: "Updated Body", title: "Updated Title" })

    expect(res.status).toBe(400)
    expect(res.body.error).toBeDefined()
  })

  it("リクエストボディが不正な場合、400 を返す", async () => {
    const res = await request(app)
      .put("/api/memo/1")
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.error).toBeDefined()
  })
})

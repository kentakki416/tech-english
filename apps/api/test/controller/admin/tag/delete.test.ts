import request from "supertest"

import { sources, sourceTags, tags } from "@repo/db"

import { AdminTagDeleteController } from "../../../../src/controller/admin/tag/delete"
import { DrizzleTagRepository } from "../../../../src/repository/drizzle/tag-repository"
import { adminRouter, mountAdminApi } from "../../../../src/routes/admin-router"
import { attachUnhandledExceptionHandler, createTestAdmin, createTestApp } from "../../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../../setup"

import { attachTag, insertSource, insertTag } from "./fixtures"

const app = createTestApp()

mountAdminApi(app, adminRouter({
  tag: { delete: new AdminTagDeleteController({ tagRepository: new DrizzleTagRepository(testDb) }) },
}))
attachUnhandledExceptionHandler(app)

let adminToken: string

/**
 * admin の access token を付けて、タグの削除の API を呼ぶ
 */
const deleteTagAsAdmin = (id: number | string) => request(app).delete(`/api/admin/tag/${id}`).set("Authorization", `Bearer ${adminToken}`)

beforeEach(async () => {
  await cleanupTestData()
  adminToken = (await createTestAdmin()).token
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("DELETE /api/admin/tag/:id", () => {
  describe("正常系", () => {
    it("204 でボディが空になり、タグを付けていたソースの紐付けが消える（ソースは残る）", async () => {
      const react = await insertTag({ name: "React" })
      const source = await insertSource("owner/a")
      await attachTag(source.id, react.id)

      const res = await deleteTagAsAdmin(react.id)

      expect(res.status).toBe(204)
      expect(res.text).toBe("")
      expect(await testDb.select().from(tags)).toHaveLength(0)
      expect(await testDb.select().from(sourceTags)).toHaveLength(0)
      expect(await testDb.select().from(sources)).toHaveLength(1)
    })
  })

  describe("異常系", () => {
    it("存在しない id なら 404 を返す", async () => {
      const res = await deleteTagAsAdmin(999999)

      expect(res.status).toBe(404)
    })

    it("id が数値でないと 400 を返す", async () => {
      const res = await deleteTagAsAdmin("abc")

      expect(res.status).toBe(400)
    })

    it.each([
      ["DB の integer の上限ちょうどは検証を通って 404", "2147483647", 404],
      ["上限を超えると 400", "2147483648", 400],
    ])("id が %s", async (_label, id, status) => {
      const res = await deleteTagAsAdmin(id)

      expect(res.status).toBe(status)
    })
  })
})

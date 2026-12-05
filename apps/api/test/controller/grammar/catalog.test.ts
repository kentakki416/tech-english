import request from "supertest"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "../setup"

import { createGrammarTestApp } from "./app"

const app = createGrammarTestApp()

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/grammar", () => {
  describe("正常系", () => {
    it("ログインしていなくても 200 で、公開した章だけの目次を返す", async () => {
      const res = await request(app).get("/api/grammar")

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        parts: [
          {
            chapters: [
              {
                description: "alpha の説明",
                exercise_count: 5,
                goals_ja: ["alpha のゴール 1", "alpha のゴール 2"],
                key: "alpha",
                minutes: 8,
                number: 1,
                required_plan: "free",
                sections: [
                  expect.objectContaining({ key: "alpha.one", kind: "read", name: "one", number: 1 }),
                  expect.objectContaining({ key: "alpha.two", kind: "practice", name: "two", number: 2 }),
                ],
                test: { exercise_count: 3, key: "alpha.test", minutes: 10, title: "章末テスト：alpha" },
                title: "alpha の章",
                top_sources: ["docs", "error_message"],
              },
            ],
            key: "basics",
            level: "basic",
            title: "基礎編",
          },
        ],
      })
    })

    it("token があっても同じ 200 を返す", async () => {
      const { token } = await createTestUser()

      const withToken = await request(app).get("/api/grammar").set("Authorization", `Bearer ${token}`)
      const withoutToken = await request(app).get("/api/grammar")

      expect(withToken.status).toBe(200)
      expect(withToken.body).toEqual(withoutToken.body)
    })

    it("大文字の /API/GRAMMAR でもログインせずに 200（公開パスの判定は大文字小文字を区別しない）", async () => {
      const res = await request(app).get("/API/GRAMMAR")

      expect(res.status).toBe(200)
    })
  })

  describe("異常系", () => {
    it.each([["/api/grammar-progress"], ["/api/grammar-progress/sections/alpha.one/answers"]])(
      "区切りの違う %s は公開にならず、token が無ければ 401",
      async (path) => {
        const res = await request(app).get(path)

        expect(res.status).toBe(401)
      },
    )
  })
})

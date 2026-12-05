import request from "supertest"

import { ANSWER_KEYS, createGrammarTestApp } from "./app"

const app = createGrammarTestApp()

describe("GET /api/grammar/tests/:chapter_key", () => {
  describe("正常系", () => {
    it("ログインしていなくても 200 で章末テストの問題を返し、正解・解説・よくある間違いが無い", async () => {
      const res = await request(app).get("/api/grammar/tests/alpha")

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        chapter_key: "alpha",
        exercises: [
          expect.objectContaining({ key: "q-1", type: "choice" }),
          expect.objectContaining({ key: "q-2", type: "choice" }),
          expect.objectContaining({ key: "q-3", type: "choice" }),
        ],
        key: "alpha.test",
        minutes: 10,
        title: "章末テスト：alpha",
      })
      for (const exercise of res.body.exercises) {
        expect(Object.keys(exercise).filter((key) => ANSWER_KEYS.includes(key))).toEqual([])
      }
    })
  })

  describe("異常系", () => {
    it.each([
      ["下書きの章", "beta"],
      ["無い章", "nothing"],
    ])("%s は 404", async (_label, chapterKey) => {
      const res = await request(app).get(`/api/grammar/tests/${chapterKey}`)

      expect(res.status).toBe(404)
    })

    it.each([
      ["大文字", "Alpha"],
      ["章末テストのキーの形", "alpha.test"],
    ])("キーの形が違う（%s）と 400", async (_label, chapterKey) => {
      const res = await request(app).get(`/api/grammar/tests/${chapterKey}`)

      expect(res.status).toBe(400)
    })
  })
})

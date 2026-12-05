import request from "supertest"

import { GRAMMAR_ANSWER_KEYS } from "../../fixture/grammar-catalog"

import { createGrammarTestApp } from "./app"

const app = createGrammarTestApp()

describe("GET /api/grammar/sections/:section_key", () => {
  describe("正常系", () => {
    it("ログインしていなくても 200 で節の中身を返し、設問に正解・解説・よくある間違いが無い", async () => {
      const res = await request(app).get("/api/grammar/sections/alpha.one")

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        blocks: expect.any(Array),
        chapter_key: "alpha",
        exercises: [
          expect.objectContaining({ key: "alpha-choice", type: "choice" }),
          expect.objectContaining({ key: "alpha-reorder", type: "reorder" }),
          expect.objectContaining({ key: "alpha-fill", type: "fill_blank" }),
        ],
        key: "alpha.one",
        kind: "read",
        minutes: 3,
        name: "one",
        number: 1,
        summary: "alpha.one の要約",
        title: "alpha.one の名前",
      })
      expect(res.body.blocks).toHaveLength(9)
      for (const exercise of res.body.exercises) {
        expect(Object.keys(exercise).filter((key) => GRAMMAR_ANSWER_KEYS.includes(key))).toEqual([])
      }
    })
  })

  describe("異常系", () => {
    it.each([
      ["下書きの章の節", "beta.one"],
      ["無い節", "alpha.nothing"],
    ])("%s は 404", async (_label, sectionKey) => {
      const res = await request(app).get(`/api/grammar/sections/${sectionKey}`)

      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 404 })
    })

    it.each([
      ["大文字", "Alpha.one"],
      ["「.」が無い", "alpha"],
      ["「.」が 2 つ", "alpha.one.two"],
      ["101 文字（境界値）", `alpha.${"a".repeat(95)}`],
    ])("キーの形が違う（%s）と 400", async (_label, sectionKey) => {
      const res = await request(app).get(`/api/grammar/sections/${sectionKey}`)

      expect(res.status).toBe(400)
    })

    it("100 文字ちょうどのキーは形が合うので 404（境界値）", async () => {
      const res = await request(app).get(`/api/grammar/sections/alpha.${"a".repeat(94)}`)

      expect(res.status).toBe(404)
    })
  })
})

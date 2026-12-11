import request from "supertest"

import { loadGrammarCatalog } from "@repo/grammar-content"

import { GrammarCatalogController } from "../../../src/controller/grammar/catalog"
import { GrammarSectionController } from "../../../src/controller/grammar/section"
import { GrammarTestController } from "../../../src/controller/grammar/test"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { createGrammarRouter } from "../../../src/routes/grammar-router"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"

/**
 * 実際の教材（下書きも）を読む。package の型と api-schema の形がずれていれば、parseResponse が 500 にする
 */
const catalog = loadGrammarCatalog()
const grammarContentRepository = new PackageGrammarContentRepository({ catalog, includeDrafts: true })

const app = createTestApp()
app.use(
  "/api/grammar",
  createGrammarRouter({
    catalog: new GrammarCatalogController(grammarContentRepository),
    section: new GrammarSectionController(grammarContentRepository),
    test: new GrammarTestController(grammarContentRepository),
  }),
)
attachUnhandledExceptionHandler(app)

const chapters = catalog.parts.flatMap((part) => part.chapters)

describe("実際の教材の中身の API", () => {
  describe("正常系", () => {
    it("目次が 200 で、全部の章が入る", async () => {
      const res = await request(app).get("/api/grammar")

      expect(res.status).toBe(200)
      expect(res.body.parts.flatMap((part: { chapters: { key: string }[] }) => part.chapters.map((chapter) => chapter.key))).toEqual(
        chapters.map((chapter) => chapter.key),
      )
    })

    it.each(chapters.flatMap((chapter) => chapter.sections.map((section) => [section.key])))("節 %s が 200", async (sectionKey) => {
      const res = await request(app).get(`/api/grammar/sections/${sectionKey}`)

      expect(res.status).toBe(200)
    })

    it.each(chapters.map((chapter) => [chapter.key]))("章 %s の章末テストが 200", async (chapterKey) => {
      const res = await request(app).get(`/api/grammar/tests/${chapterKey}`)

      expect(res.status).toBe(200)
    })
  })
})

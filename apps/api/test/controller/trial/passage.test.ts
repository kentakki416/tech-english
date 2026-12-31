import request from "supertest"

import type { PassageDifficulty } from "@repo/domain"

import { TrialPassageController } from "../../../src/controller/trial/passage"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { trialRouter } from "../../../src/routes/trial-router"
import { insertGeneratedPassage } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const passageRepository = new DrizzlePassageRepository(testDb)

const app = createTestApp()

app.use("/api/trial", trialRouter({ passage: new TrialPassageController({ passageRepository }) }))
attachUnhandledExceptionHandler(app)

/**
 * 難易度 difficulty の生成済みの問題（設問・用語集つき）を、状態 status（既定は公開中）で入れ、入れた行をまとめて返す
 */
const insertPassageWithDifficulty = async (difficulty: PassageDifficulty, status: "draft" | "published" = "published") =>
  insertGeneratedPassage({ difficulty, publishedAt: status === "published" ? new Date("2026-10-12T03:00:00.000Z") : null, status })

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/trial/passage", () => {
  describe("正常系", () => {
    it("ログインせずに、公開中の Easy の問題を正解を除いた形で返す（語義設問の対象語句を用語集から除き、用語集の語句だけを押せる）", async () => {
      const { glossary, passage, questions } = await insertPassageWithDifficulty(1)
      await insertPassageWithDifficulty(2)
      await insertPassageWithDifficulty(1, "draft")

      const res = await request(app).get("/api/trial/passage")

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        attribution: expect.objectContaining({ license_spdx: "CC-BY-4.0", source_name: "React 公式ドキュメント" }),
        blocks: expect.any(Array),
        glossary: [glossary[0], glossary[2]].map((entry) => ({
          id: entry?.id,
          lemma: entry?.lemma,
          meaning_ja: entry?.meaningJa,
          note_ja: entry?.noteJa,
          part_of_speech: entry?.partOfSpeech,
          surface: entry?.surface,
        })),
        passage: { id: passage.id, difficulty: 1, is_published: true, title: "Synchronizing with Effects", word_count: 60 },
        questions: questions.map((question) => ({
          id: question.id,
          choices: question.choices,
          choices_ja: question.choicesJa,
          order_index: question.orderIndex,
          prompt: question.prompt,
          prompt_ja: question.promptJa,
          type: question.type,
        })),
      })
      const segments: { can_look_up?: boolean; glossary_entry_id?: number; text: string }[] = res.body.blocks.flatMap(
        (block: { segments: unknown[] }) => block.segments,
      )
      expect(segments.filter((segment) => segment.can_look_up)).toEqual([
        { can_look_up: true, glossary_entry_id: glossary[0]?.id, kind: "word", text: "stay in sync with" },
        { can_look_up: true, glossary_entry_id: glossary[2]?.id, kind: "word", text: "opt out of" },
      ])
    })
  })

  describe("異常系", () => {
    it("公開中の Easy の問題が無ければ 404 を返す（下書きの Easy と公開中の Normal は使わない）", async () => {
      await insertPassageWithDifficulty(2)
      await insertPassageWithDifficulty(1, "draft")

      const res = await request(app).get("/api/trial/passage")

      expect(res.status).toBe(404)
    })
  })
})

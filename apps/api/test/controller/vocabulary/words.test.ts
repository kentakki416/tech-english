import request from "supertest"

import { VocabularyWordsController } from "../../../src/controller/vocabulary/words"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { vocabularyRouter } from "../../../src/routes/vocabulary-router"
import { PASSAGE_BLOCKS } from "../../fixture/passage-content"
import { insertReadPassage, insertStarterVocabularyEntry, insertVocabularyCard } from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/vocabulary",
  vocabularyRouter({ words: new VocabularyWordsController(
    { userRepository: new DrizzleUserRepository(testDb), vocabularyRepository: new DrizzleVocabularyRepository(testDb) },
  ) }),
)
attachUnhandledExceptionHandler(app)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/vocabulary/words", () => {
  describe("正常系", () => {
    it("問題を解いていないユーザーにも、最初の束の語がまだ出ていない単語に、意味と例文の強調の位置まで返る", async () => {
      const { token } = await createTestUser()
      await insertStarterVocabularyEntry({
        lemma: "deprecate",
        meaningJa: "非推奨にする",
        noteJa: "一般の英語では「強く反対する」。",
        sentence: "The `connect()` method is deprecated.",
        surface: "deprecated",
      })

      const res = await request(app).get("/api/vocabulary/words?status=new").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        next_cursor: null,
        words: [
          {
            citation: "自作",
            due_date: null,
            lemma: "deprecate",
            meaning_ja: "非推奨にする",
            meaning_source: "starter",
            note_ja: "一般の英語では「強く反対する」。",
            part_of_speech: "動詞",
            passage: null,
            sentence: { highlight_end: 36, highlight_start: 26, text: "The `connect()` method is deprecated." },
            short_meaning_ja: "非推奨にする",
            stage: null,
            surface: "deprecated",
          },
        ],
      })
    })

    it("復習中の単語は、段階と次に出す日を、出会った問題と本文の 1 文と合わせて返す", async () => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertVocabularyCard(user.id, { dueDate: "2026-10-20", lemma: "opt out of", stage: 2 })

      const res = await request(app).get("/api/vocabulary/words?status=learning").set("Authorization", `Bearer ${token}`)

      const optOutText = PASSAGE_BLOCKS[4].text
      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        next_cursor: null,
        words: [
          {
            citation: null,
            due_date: "2026-10-20",
            lemma: "opt out of",
            meaning_ja: "〜をやめる、（既定の動作を）無効にする",
            meaning_source: "glossary",
            note_ja: null,
            part_of_speech: "熟語",
            passage: { id: read.passage.id, title: read.passage.title },
            sentence: { highlight_end: optOutText.indexOf("opt out of") + 10, highlight_start: optOutText.indexOf("opt out of"), text: optOutText },
            short_meaning_ja: "〜をやめる、（既定の動作を）無効にする",
            stage: 2,
            surface: "opt out of",
          },
        ],
      })
    })

    it("区分ごとに、まだ出ていない単語・段階 3 までのカード・段階 4 のカードだけを返す（境界値）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertVocabularyCard(user.id, { dueDate: "2026-11-13", lemma: "escape hatch", stage: 3 })
      await insertVocabularyCard(user.id, { dueDate: null, lemma: "opt out of", stage: 4 })

      const lemmasByStatus = Object.fromEntries(
        await Promise.all(
          ["new", "learning", "mastered"].map(async (status) => {
            const res = await request(app).get(`/api/vocabulary/words?status=${status}`).set("Authorization", `Bearer ${token}`)
            return [status, res.body.words.map((word: { lemma: string; stage: number | null }) => [word.lemma, word.stage])]
          }),
        ),
      )

      expect(lemmasByStatus).toEqual({
        learning: [["escape hatch", 3]],
        mastered: [["opt out of", 4]],
        new: [["stay in sync with", null]],
      })
    })

    it("limit より多ければ next_cursor にそのページの最後の見出し語を返し、それを cursor に渡すと続きを返す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const first = await request(app).get("/api/vocabulary/words?status=new&limit=2").set("Authorization", `Bearer ${token}`)
      const second = await request(app)
        .get("/api/vocabulary/words")
        .query({ cursor: first.body.next_cursor, limit: 2, status: "new" })
        .set("Authorization", `Bearer ${token}`)

      expect(first.status).toBe(200)
      expect(first.body.words.map((word: { lemma: string }) => word.lemma)).toEqual(["escape hatch", "opt out of"])
      expect(first.body.next_cursor).toBe("opt out of")
      expect(second.status).toBe(200)
      expect(second.body).toEqual({ next_cursor: null, words: [expect.objectContaining({ lemma: "stay in sync with" })] })
    })

    it("q を付けると、区分の中でその文字で始まる見出し語だけを、大文字小文字を区別せずに返す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertStarterVocabularyEntry({ lemma: "option", sentence: "Pass the option to the CLI.", surface: "option" })
      await insertVocabularyCard(user.id, { dueDate: "2026-10-20", lemma: "escape hatch", stage: 1 })

      const newWords = await request(app).get("/api/vocabulary/words").query({ q: "OPT", status: "new" }).set("Authorization", `Bearer ${token}`)
      const learning = await request(app).get("/api/vocabulary/words").query({ q: "es", status: "learning" }).set("Authorization", `Bearer ${token}`)
      const unmatched = await request(app).get("/api/vocabulary/words").query({ q: "st", status: "learning" }).set("Authorization", `Bearer ${token}`)

      expect(newWords.status).toBe(200)
      expect(newWords.body.words.map((word: { lemma: string }) => word.lemma)).toEqual(["opt out of", "option"])
      expect(learning.body.words.map((word: { lemma: string }) => word.lemma)).toEqual(["escape hatch"])
      expect(unmatched.body).toEqual({ next_cursor: null, words: [] })
    })

    it("q と cursor を一緒に渡すと、q で絞った語の続きを返す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertStarterVocabularyEntry({ lemma: "option", sentence: "Pass the option to the CLI.", surface: "option" })

      const first = await request(app).get("/api/vocabulary/words").query({ limit: 1, q: "opt", status: "new" }).set("Authorization", `Bearer ${token}`)
      const second = await request(app)
        .get("/api/vocabulary/words")
        .query({ cursor: first.body.next_cursor, limit: 1, q: "opt", status: "new" })
        .set("Authorization", `Bearer ${token}`)

      expect(first.body.words.map((word: { lemma: string }) => word.lemma)).toEqual(["opt out of"])
      expect(first.body.next_cursor).toBe("opt out of")
      expect(second.body).toEqual({ next_cursor: null, words: [expect.objectContaining({ lemma: "option" })] })
    })

    it("ちょうど limit 語なら next_cursor は null（境界値）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).get("/api/vocabulary/words?status=new&limit=3").set("Authorization", `Bearer ${token}`)

      expect(res.body.words).toHaveLength(3)
      expect(res.body.next_cursor).toBeNull()
    })
  })

  describe("異常系", () => {
    it("トークンなしは 401", async () => {
      expect((await request(app).get("/api/vocabulary/words?status=new")).status).toBe(401)
    })

    it("トークンのユーザーが存在しなければ 401", async () => {
      const res = await request(app).get("/api/vocabulary/words?status=new").set("Authorization", `Bearer ${generateAccessToken(999999)}`)
      expect(res.status).toBe(401)
    })

    it.each([
      ["status が無い", ""],
      ["status が区分に無い値", "status=due"],
      ["limit が 0", "status=new&limit=0"],
      ["limit が 51", "status=new&limit=51"],
      ["cursor が空", "status=new&cursor="],
      ["cursor が 201 文字", `status=new&cursor=${"a".repeat(201)}`],
      ["q が空白だけ", "status=new&q=%20%20"],
      ["q が 201 文字", `status=new&q=${"a".repeat(201)}`],
    ])("%s なら 400", async (_label, queryString) => {
      const { token } = await createTestUser()

      const res = await request(app).get(`/api/vocabulary/words?${queryString}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(400)
    })
  })
})

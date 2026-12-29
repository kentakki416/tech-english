import request from "supertest"

import { userSubscriptions, vocabularyCards, vocabularyReviews } from "@repo/db"
import { PLAN_LIMITS, VOCABULARY_DAILY_NEW_WORD_LIMIT } from "@repo/domain"

import { VocabularySessionController } from "../../../src/controller/vocabulary/session"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzlePassageAudioRepository } from "../../../src/repository/drizzle/passage-audio-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { DrizzleWordAudioRepository } from "../../../src/repository/drizzle/word-audio-repository"
import { vocabularyRouter } from "../../../src/routes/vocabulary-router"
import { insertPassageAudio } from "../../fixture/passage"
import { PASSAGE_BLOCKS } from "../../fixture/passage-content"
import {
  insertDictionaryEntry,
  insertLookedUpWords,
  insertNewWordsStartedOn,
  insertReadPassage,
  insertReviewsOn,
  insertStarterVocabularyEntry,
  insertVocabularyCard,
  insertVocabularyCards,
  insertWordAudio,
  insertWordLookup,
} from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

const AUDIO_BASE = "https://cdn.example.com"

app.use(
  "/api/vocabulary",
  vocabularyRouter({
    session: new VocabularySessionController(
      {
        passageAudioRepository: new DrizzlePassageAudioRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
        vocabularyRepository: new DrizzleVocabularyRepository(testDb),
        wordAudioRepository: new DrizzleWordAudioRepository(testDb),
      },
      { audioPublicUrlBase: AUDIO_BASE, promoProUntil: null },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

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

describe("GET /api/vocabulary/session", () => {
  describe("正常系", () => {
    it("問題を解いていないユーザーは cards が空", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ cards: [], remaining_count: 0, today: formatToday(user.timezone) })
    })

    it("問題を解いていないユーザーにも、最初の束の語が出す順にカードで返る（問題は null、出典と例文の強調の位置まで）", async () => {
      const { token, user } = await createTestUser()
      await insertStarterVocabularyEntry({ position: 1 })
      await insertStarterVocabularyEntry({
        lemma: "deprecate",
        meaningJa: "非推奨にする",
        noteJa: "一般の英語では「強く反対する」。",
        position: 0,
        sentence: "The `connect()` method is deprecated.",
        surface: "deprecated",
      })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        cards: [
          {
            citation: "自作",
            lemma: "deprecate",
            meaning_ja: "非推奨にする",
            meaning_source: "starter",
            note_ja: "一般の英語では「強く反対する」。",
            part_of_speech: "動詞",
            passage: null,
            pronunciation: { sentence: null, word_url: null },
            sentence: { highlight_end: 36, highlight_start: 26, text: "The `connect()` method is deprecated." },
            short_meaning_ja: "非推奨にする",
            stage: null,
            surface: "deprecated",
          },
          expect.objectContaining({ lemma: "ensure", meaning_source: "starter", passage: null }),
        ],
        remaining_count: 0,
        today: formatToday(user.timezone),
      })
    })

    it("調べた単語 → 読んだ本文の用語集の順にカードが並び、1 文の強調の位置まで返る", async () => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertDictionaryEntry("logic", "論理 / 理屈")
      await insertWordLookup(read.attempt, { lemma: "logic", source: "dictionary", surface: "logic" })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      const logicText = PASSAGE_BLOCKS[2].text
      const optOutText = PASSAGE_BLOCKS[4].text
      expect(res.status).toBe(200)
      expect(res.body.cards.map((card: { lemma: string }) => card.lemma)).toEqual(["logic", "stay in sync with", "escape hatch", "opt out of"])
      expect(res.body.cards[0]).toEqual({
        citation: null,
        lemma: "logic",
        meaning_ja: "論理 / 理屈",
        meaning_source: "dictionary",
        note_ja: null,
        part_of_speech: null,
        passage: { id: read.passage.id, title: read.passage.title },
        pronunciation: { sentence: null, word_url: null },
        sentence: { highlight_end: logicText.indexOf("logic") + 5, highlight_start: logicText.indexOf("logic"), text: logicText },
        short_meaning_ja: "論理、理屈",
        stage: null,
        surface: "logic",
      })
      expect(res.body.cards[3]).toEqual({
        citation: null,
        lemma: "opt out of",
        meaning_ja: "〜をやめる、（既定の動作を）無効にする",
        meaning_source: "glossary",
        note_ja: null,
        part_of_speech: "熟語",
        passage: { id: read.passage.id, title: read.passage.title },
        pronunciation: { sentence: null, word_url: null },
        sentence: { highlight_end: optOutText.indexOf("opt out of") + 10, highlight_start: optOutText.indexOf("opt out of"), text: optOutText },
        short_meaning_ja: "〜をやめる、（既定の動作を）無効にする",
        stage: null,
        surface: "opt out of",
      })
    })

    it("辞書の語が技術の文脈の短い意味の表にある語（switch）なら、short_meaning_ja は表の訳、meaning_ja は辞書の全文のまま", async () => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const switchMeaningJa = "(特にむち打ち用の)『しなやかな小枝』(棒) / (しなやかな小枝・棒などで)むち打つこと / (電気の)『スイッチ』,開閉器"
      await insertDictionaryEntry("switch", switchMeaningJa)
      await insertWordLookup(read.attempt, { lemma: "switch", source: "dictionary", surface: "switches" })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.cards[0]).toMatchObject({
        lemma: "switch",
        meaning_ja: switchMeaningJa,
        meaning_source: "dictionary",
        short_meaning_ja: "切り替える、スイッチ",
      })
    })

    it("見出し語の発音が ready なら単語の URL、元の問題の読み上げの音声が ready なら 1 文の区間を返す（できていないカードは null）", async () => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const logicText = PASSAGE_BLOCKS[2].text
      await insertDictionaryEntry("logic", "論理 / 理屈")
      await insertWordLookup(read.attempt, { lemma: "logic", source: "dictionary", surface: "logic" })
      await insertWordAudio("logic")
      await insertWordAudio("escape hatch", { audioKey: null, generatedAt: null, status: "pending", textHash: null })
      await insertPassageAudio(read.passage.id, {
        manifest: {
          blocks: [{
            blockIndex: 2,
            parts: [{
              durationMs: 6000,
              key: `passages/${read.passage.id}/h/2-0.mp3`,
              words: [[120, 300, 0, 2], [5200, 5800, logicText.length - 7, logicText.length - 1]],
            }],
          }],
        },
      })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      const pronunciations = Object.fromEntries(
        res.body.cards.map((card: { lemma: string, pronunciation: unknown }) => [card.lemma, card.pronunciation]),
      )
      expect(pronunciations).toEqual({
        "escape hatch": { sentence: null, word_url: null },
        "logic": {
          sentence: { end_ms: 5800, start_ms: 120, url: `${AUDIO_BASE}/passages/${read.passage.id}/h/2-0.mp3` },
          word_url: `${AUDIO_BASE}/words/logic.mp3`,
        },
        "opt out of": { sentence: null, word_url: null },
        "stay in sync with": { sentence: null, word_url: null },
      })
    })

    it("今日の復習のカードが新しい単語より先に来て、段階が入る", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertVocabularyCard(user.id, { dueDate: "2026-01-01", lemma: "opt out of", stage: 2 })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.body.cards.map((card: { lemma: string, stage: number | null }) => [card.lemma, card.stage])).toEqual([
        ["opt out of", 2],
        ["stay in sync with", null],
        ["escape hatch", null],
      ])
    })

    it.each([
      ["1 回分より多い（12 枚）", 10, 2],
      ["ちょうど 1 回分（10 枚）", 8, 0],
      ["1 回分より少ない（5 枚）", 3, 0],
    ])("今日の分が %s なら、1 回分を選んだ後の残りの枚数を返す（次に出す日が先のカードは数えない）", async (_label, lookupCount, remainingCount) => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, lookupCount)
      await insertVocabularyCard(user.id, { dueDate: "2999-01-01", lemma: "opt out of", stage: 2 })

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.cards).toHaveLength(Math.min(lookupCount + 2, 10))
      expect(res.body.remaining_count).toBe(remainingCount)
    })

    it("今日の復習が 1 回分より多ければ、入らなかった復習を残りに数える", async () => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      for (const index of Array.from({ length: 11 }, (_, i) => i)) {
        await insertDictionaryEntry(`word${index}`, `意味 ${index}`)
        await insertWordLookup(read.attempt, { lemma: `word${index}`, source: "dictionary", surface: `word${index}` })
        await insertVocabularyCard(user.id, { dueDate: "2026-01-01", lemma: `word${index}`, stage: 1 })
      }

      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(res.body.cards.map((card: { stage: number | null }) => card.stage)).toEqual(Array.from({ length: 10 }, () => 1))
      expect(res.body.remaining_count).toBe(1 + 3)
    })

    it("呼んでもカードと答えの行は増えない（読み取りのみ）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

      expect(await testDb.$count(vocabularyCards)).toBe(0)
      expect(await testDb.$count(vocabularyReviews)).toBe(0)
    })

    describe("新しい単語の 1 日の上限", () => {
      /**
       * テストのユーザーの timezone（Asia/Tokyo）では 2026-10-15、UTC では 2026-10-14。
       * 答えを入れてからリクエストまでの間に日付が変わらないよう、Date だけを止める（タイマーは動かす）
       */
      const NOW = new Date("2026-10-14T15:30:00.000Z")

      /**
       * 新しい単語の候補を 15 語（調べた単語 12 語と、読んだ本文の用語集 3 語）入れたユーザーを作る
       */
      const setupUserWithNewWords = async () => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
        const { token, user } = await createTestUser()
        const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
        await insertLookedUpWords(read.attempt, 12)
        return { token, user }
      }

      it("今日始めた新しい単語が上限に達していれば、新しい単語を出さず、今日の残りにも数えない", async () => {
        const { token, user } = await setupUserWithNewWords()
        await insertNewWordsStartedOn(user.id, "2026-10-15", VOCABULARY_DAILY_NEW_WORD_LIMIT)

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.status).toBe(200)
        expect(res.body).toEqual({ cards: [], remaining_count: 0, today: "2026-10-15" })
      })

      it("上限まであと 3 語なら、新しい単語を 3 語だけ出し、今日の残りに上限を超える新しい単語を数えない", async () => {
        const { token, user } = await setupUserWithNewWords()
        await insertNewWordsStartedOn(user.id, "2026-10-15", VOCABULARY_DAILY_NEW_WORD_LIMIT - 3)

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.body.cards.map((card: { stage: number | null }) => card.stage)).toEqual([null, null, null])
        expect(res.body.remaining_count).toBe(0)
      })

      it("users.timezone で前の日（UTC では今日）に始めた新しい単語は上限に数えない（日付の境目）", async () => {
        const { token, user } = await setupUserWithNewWords()
        await insertNewWordsStartedOn(user.id, "2026-10-14", VOCABULARY_DAILY_NEW_WORD_LIMIT)

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.body.cards).toHaveLength(10)
        expect(res.body.remaining_count).toBe(15 - 10)
      })

      it("上限に達していても、今日の復習のカードは上限に数えずに出す", async () => {
        const { token, user } = await setupUserWithNewWords()
        await insertNewWordsStartedOn(user.id, "2026-10-15", VOCABULARY_DAILY_NEW_WORD_LIMIT)
        await insertVocabularyCard(user.id, { dueDate: "2026-10-15", lemma: "word0", stage: 2 })

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.body.cards.map((card: { lemma: string, stage: number | null }) => [card.lemma, card.stage])).toEqual([["word0", 2]])
        expect(res.body.remaining_count).toBe(0)
      })

      /**
       * 新しい単語は、1 日の新しい単語の上限の残りと、Free のカードの数の上限の残りの少ない方まで出す
       */
      it.each([
        ["カードの残り（2 枚）の方が少なければ、カードの残りまで", 0, PLAN_LIMITS.vocabularyCards - 2, 2],
        ["1 日の新しい単語の残り（1 語）の方が少なければ、その残りまで", VOCABULARY_DAILY_NEW_WORD_LIMIT - 1, PLAN_LIMITS.vocabularyCards - VOCABULARY_DAILY_NEW_WORD_LIMIT - 10, 1],
      ])("Free のカードの数の上限と両方が効く：%s", async (_label, newStartedTodayCount, otherCardCount, newCardCount) => {
        const { token, user } = await setupUserWithNewWords()
        await insertNewWordsStartedOn(user.id, "2026-10-15", newStartedTodayCount)
        await insertVocabularyCards(user.id, otherCardCount)

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.body.cards.map((card: { stage: number | null }) => card.stage)).toEqual(Array.from({ length: newCardCount }, () => null))
        expect(res.body.remaining_count).toBe(0)
      })
    })

    describe("Free の単語帳の上限", () => {
      /**
       * テストのユーザーの timezone（Asia/Tokyo）では 2026-10-15
       */
      const NOW = new Date("2026-10-14T15:30:00.000Z")

      /**
       * 読んだ本文の用語集の 3 語を今日の復習のカードにし、ほかのカードの今日の復習を reviewedTodayCount 枚答えたユーザーを作る
       */
      const setupUserWithDueCards = async (reviewedTodayCount: number) => {
        vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
        const { token, user } = await createTestUser()
        await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
        for (const lemma of ["stay in sync with", "escape hatch", "opt out of"]) await insertVocabularyCard(user.id, { dueDate: "2026-10-15", lemma })
        await insertReviewsOn(user.id, "2026-10-15", reviewedTodayCount)
        return { token, user }
      }

      it.each([
        ["上限の 2 枚手前", PLAN_LIMITS.vocabularyDailyReviews - 2, 2],
        ["上限ちょうど", PLAN_LIMITS.vocabularyDailyReviews, 0],
      ])("今日の復習を%s（%d 枚）まで答えていれば、今日の復習は %d 枚だけ出し、上限で出せない復習を残りに数えない（境界値）", async (_label, reviewedTodayCount, dueCardCount) => {
        const { token } = await setupUserWithDueCards(reviewedTodayCount)

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.status).toBe(200)
        expect(res.body.cards).toHaveLength(dueCardCount)
        expect(res.body.remaining_count).toBe(0)
      })

      it("Pro は今日の復習を上限まで答えていても、今日の復習を全部出す", async () => {
        const { token, user } = await setupUserWithDueCards(PLAN_LIMITS.vocabularyDailyReviews)
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-10-01T00:00:00.000Z"), userId: user.id })

        const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)

        expect(res.body.cards).toHaveLength(3)
      })
    })
  })

  describe("異常系", () => {
    it("トークンなしは 401", async () => {
      const res = await request(app).get("/api/vocabulary/session")
      expect(res.status).toBe(401)
    })

    it("無効なトークンは 401", async () => {
      const res = await request(app).get("/api/vocabulary/session").set("Authorization", "Bearer invalid")
      expect(res.status).toBe(401)
    })

    it("トークンのユーザーが存在しなければ 401", async () => {
      const res = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${generateAccessToken(999999)}`)
      expect(res.status).toBe(401)
    })
  })
})

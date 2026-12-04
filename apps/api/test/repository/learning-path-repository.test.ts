import { eq, learningPathCompletions, readingAttempts } from "@repo/db"

import type { InsertLearningPathCompletionInput } from "../../src/repository"
import { DrizzleLearningPathRepository } from "../../src/repository/drizzle/learning-path-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertPathCompletion } from "../fixture/learning-path"
import { insertAttemptUser, insertGeneratedPassage, insertReadingAttempt } from "../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../fixture/vocabulary"

const learningPathRepository = new DrizzleLearningPathRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const at = (iso: string): Date => new Date(iso)

/**
 * トランザクションの中の読み取りを確かめた後に、書いた行を巻き戻すため
 */
class RollbackForTest extends Error {}

const insertAttempt = async (userId: number) => {
  const generated = await insertGeneratedPassage({ publishedAt: at("2026-10-01T03:00:00.000Z"), status: "published" })
  return insertReadingAttempt(generated.passage.id, { userId })
}

const buildReadingInput = (userId: number, overrides: Partial<InsertLearningPathCompletionInput> = {}): InsertLearningPathCompletionInput => ({
  completedAt: at("2026-12-04T01:00:00.000Z"),
  readingAttemptId: null,
  tileKey: "warmup.reading-1",
  tileKind: "reading",
  userId,
  vocabularyReviewId: null,
  ...overrides,
})

const insertInTransaction = async (inputs: InsertLearningPathCompletionInput[]) =>
  transactionRunner.run(async (tx) => learningPathRepository.insertCompletions(inputs, tx))

const selectCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("LearningPathRepository", () => {
  describe("insertCompletions", () => {
    describe("正常系", () => {
      it("入れた行を返す", async () => {
        const user = await insertAttemptUser()
        const attempt = await insertAttempt(user.id)

        const inserted = await insertInTransaction([buildReadingInput(user.id, { readingAttemptId: attempt.id })])

        expect(inserted).toEqual([
          {
            id: expect.any(Number),
            celebratedAt: null,
            completedAt: at("2026-12-04T01:00:00.000Z"),
            readingAttemptId: attempt.id,
            tileKey: "warmup.reading-1",
            tileKind: "reading",
            vocabularyReviewId: null,
          },
        ])
        expect(await selectCompletions(user.id)).toMatchObject([
          { completedAt: at("2026-12-04T01:00:00.000Z"), readingAttemptId: attempt.id, tileKey: "warmup.reading-1", userId: user.id },
        ])
      })
    })

    describe("異常系", () => {
      it("同じユーザーの同じマスは 2 行目を入れず、空を返す（ほかのユーザーの同じマスは入る）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertInTransaction([buildReadingInput(user.id)])

        const second = await insertInTransaction([buildReadingInput(user.id, { completedAt: at("2026-12-04T02:00:00.000Z") })])
        const otherUser = await insertInTransaction([buildReadingInput(other.id)])

        expect(second).toEqual([])
        expect(otherUser).toHaveLength(1)
        expect(await selectCompletions(user.id)).toMatchObject([{ completedAt: at("2026-12-04T01:00:00.000Z") }])
      })

      it("同じ挑戦・同じ答えで 2 つ目のマスは埋めない（1 つの活動で埋めるマスは 1 つ）", async () => {
        const user = await insertAttemptUser()
        const attempt = await insertAttempt(user.id)
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        const review = await insertVocabularyReview(user.id, card.id)
        await insertInTransaction([
          buildReadingInput(user.id, { readingAttemptId: attempt.id }),
          buildReadingInput(user.id, { tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", vocabularyReviewId: review.id }),
        ])

        const sameAttempt = await insertInTransaction([buildReadingInput(user.id, { readingAttemptId: attempt.id, tileKey: "warmup.reading-2" })])
        const sameReview = await insertInTransaction([
          buildReadingInput(user.id, { tileKey: "warmup.vocabulary-2", tileKind: "vocabulary", vocabularyReviewId: review.id }),
        ])

        expect(sameAttempt).toEqual([])
        expect(sameReview).toEqual([])
        expect((await selectCompletions(user.id)).map((row) => row.tileKey)).toEqual(["warmup.reading-1", "warmup.vocabulary-1"])
      })

      it("活動なしのマス（挑戦も答えも NULL）は一意の索引にぶつからず、いくつでも入る", async () => {
        const user = await insertAttemptUser()

        const inserted = await insertInTransaction([
          buildReadingInput(user.id),
          buildReadingInput(user.id, { tileKey: "warmup.vocabulary-1", tileKind: "vocabulary" }),
        ])

        expect(inserted).toHaveLength(2)
      })

      it.each([
        ["読解のマスに答えの ID", { tileKind: "reading" as const, vocabularyReviewId: 1 }],
        ["単語のマスに挑戦の ID", { readingAttemptId: 1, tileKind: "vocabulary" as const }],
        ["文法の節のマスに挑戦の ID", { readingAttemptId: 1, tileKind: "grammar_section" as const }],
      ])("活動の種類に合わない ID は CHECK 制約で入らない: %s", async (_label, overrides) => {
        const user = await insertAttemptUser()

        await expect(insertInTransaction([buildReadingInput(user.id, overrides)])).rejects.toThrow()
        expect(await selectCompletions(user.id)).toEqual([])
      })

      it("PATH_TILE_KINDS に無い種類は CHECK 制約で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(insertInTransaction([buildReadingInput(user.id, { tileKind: "listening" as never })])).rejects.toThrow()
      })

      it("渡す行が無ければ DB を読まずに空を返す", async () => {
        expect(await insertInTransaction([])).toEqual([])
      })
    })
  })

  describe("findCompletions", () => {
    describe("正常系", () => {
      it("completed_at, id の順に返し、読解のマスにはそのマスを埋めた挑戦の問題を付ける", async () => {
        const user = await insertAttemptUser()
        const attempt = await insertAttempt(user.id)
        const vocabulary = await insertPathCompletion(user.id, {
          completedAt: at("2026-12-04T02:00:00.000Z"),
          tileKey: "warmup.vocabulary-1",
          tileKind: "vocabulary",
        })
        const reading = await insertPathCompletion(user.id, {
          celebratedAt: at("2026-12-04T01:05:00.000Z"),
          completedAt: at("2026-12-04T01:00:00.000Z"),
          readingAttemptId: attempt.id,
          tileKey: "warmup.reading-1",
          tileKind: "reading",
        })
        const sameTime = await insertPathCompletion(user.id, {
          completedAt: at("2026-12-04T02:00:00.000Z"),
          tileKey: "warmup.reading-2",
          tileKind: "reading",
        })

        const completions = await learningPathRepository.findCompletions(user.id)

        expect(completions).toEqual([
          {
            id: reading.id,
            celebratedAt: at("2026-12-04T01:05:00.000Z"),
            completedAt: at("2026-12-04T01:00:00.000Z"),
            passageId: attempt.passageId,
            readingAttemptId: attempt.id,
            tileKey: "warmup.reading-1",
            tileKind: "reading",
            vocabularyReviewId: null,
          },
          expect.objectContaining({ id: vocabulary.id, passageId: null }),
          expect.objectContaining({ id: sameTime.id, passageId: null }),
        ])
      })

      it("primary から読むことを指定しても同じ行を返す", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: at("2026-12-04T01:00:00.000Z"), tileKey: "warmup.reading-1", tileKind: "reading" })

        expect(await learningPathRepository.findCompletions(user.id, { fromPrimary: true })).toEqual([
          expect.objectContaining({ tileKey: "warmup.reading-1" }),
        ])
      })

      it("tx を渡すと、同じトランザクションで入れたばかりの行が見える", async () => {
        const user = await insertAttemptUser()
        let seen: string[] = []

        await expect(
          transactionRunner.run(async (tx) => {
            await learningPathRepository.insertCompletions([buildReadingInput(user.id)], tx)
            seen = (await learningPathRepository.findCompletions(user.id, { tx })).map((completion) => completion.tileKey)
            throw new RollbackForTest()
          }),
        ).rejects.toThrow(RollbackForTest)

        expect(seen).toEqual(["warmup.reading-1"])
        expect(await learningPathRepository.findCompletions(user.id)).toEqual([])
      })
    })

    describe("異常系", () => {
      it("挑戦の行が消えても（ソースの削除）マスは埋まったまま返し、問題は null になる", async () => {
        const user = await insertAttemptUser()
        const attempt = await insertAttempt(user.id)
        await insertPathCompletion(user.id, {
          completedAt: at("2026-12-04T01:00:00.000Z"),
          readingAttemptId: attempt.id,
          tileKey: "warmup.reading-1",
          tileKind: "reading",
        })

        await testDb.delete(readingAttempts).where(eq(readingAttempts.id, attempt.id))

        expect(await learningPathRepository.findCompletions(user.id)).toEqual([
          expect.objectContaining({ passageId: null, readingAttemptId: attempt.id, tileKey: "warmup.reading-1" }),
        ])
      })

      it("ほかのユーザーの行は返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertPathCompletion(other.id, { completedAt: at("2026-12-04T01:00:00.000Z"), tileKey: "warmup.reading-1", tileKind: "reading" })

        expect(await learningPathRepository.findCompletions(user.id)).toEqual([])
      })
    })
  })

  describe("markCelebrated", () => {
    describe("正常系", () => {
      it("演出待ちでキーが合う行だけに時刻を入れ、更新した行を返す", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: at("2026-12-04T01:00:00.000Z"), tileKey: "warmup.reading-1", tileKind: "reading" })
        await insertPathCompletion(user.id, { completedAt: at("2026-12-04T02:00:00.000Z"), tileKey: "warmup.vocabulary-1", tileKind: "vocabulary" })
        const celebratedAt = at("2026-12-04T03:00:00.000Z")

        const marked = await learningPathRepository.markCelebrated(user.id, ["warmup.reading-1", "warmup.reading-2"], celebratedAt)

        expect(marked).toEqual([expect.objectContaining({ celebratedAt, tileKey: "warmup.reading-1" })])
        expect(await selectCompletions(user.id)).toMatchObject([
          { celebratedAt, tileKey: "warmup.reading-1" },
          { celebratedAt: null, tileKey: "warmup.vocabulary-1" },
        ])
      })
    })

    describe("異常系", () => {
      it("2 回目は何も更新せず空を返し、時刻は 1 回目のまま", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: at("2026-12-04T01:00:00.000Z"), tileKey: "warmup.reading-1", tileKind: "reading" })
        await learningPathRepository.markCelebrated(user.id, ["warmup.reading-1"], at("2026-12-04T03:00:00.000Z"))

        const second = await learningPathRepository.markCelebrated(user.id, ["warmup.reading-1"], at("2026-12-04T04:00:00.000Z"))

        expect(second).toEqual([])
        expect(await selectCompletions(user.id)).toMatchObject([{ celebratedAt: at("2026-12-04T03:00:00.000Z") }])
      })

      it("ほかのユーザーの同じキーの行は更新しない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertPathCompletion(other.id, { completedAt: at("2026-12-04T01:00:00.000Z"), tileKey: "warmup.reading-1", tileKind: "reading" })

        expect(await learningPathRepository.markCelebrated(user.id, ["warmup.reading-1"], at("2026-12-04T03:00:00.000Z"))).toEqual([])
        expect(await selectCompletions(other.id)).toMatchObject([{ celebratedAt: null }])
      })

      it("キーが無ければ DB を読まずに空を返す", async () => {
        const user = await insertAttemptUser()

        expect(await learningPathRepository.markCelebrated(user.id, [], at("2026-12-04T03:00:00.000Z"))).toEqual([])
      })
    })
  })

  describe("countVocabularyReviewsSince", () => {
    const SINCE = at("2026-12-04T01:00:00.000Z")

    /**
     * created_at が since の 1 ミリ秒前・ちょうど・1 ミリ秒後の 3 つの答え（study_date は 2026-12-04）と、2 日前の答え・ほかのユーザーの答え
     */
    const insertReviewsAroundSince = async () => {
      const user = await insertAttemptUser()
      const other = await insertAttemptUser()
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      const otherCard = await insertVocabularyCard(other.id, { lemma: "opt out of" })
      for (const offset of [-1, 0, 1]) {
        await insertVocabularyReview(user.id, card.id, { createdAt: new Date(SINCE.getTime() + offset), studyDate: "2026-12-04" })
      }
      await insertVocabularyReview(user.id, card.id, { createdAt: at("2026-12-02T01:00:00.000Z"), studyDate: "2026-12-02" })
      await insertVocabularyReview(other.id, otherCard.id, { createdAt: at("2026-12-04T05:00:00.000Z"), studyDate: "2026-12-04" })
      return user
    }

    const countInTransaction = async (userId: number, range: { since: Date | null; studyDate: string }) =>
      transactionRunner.run(async (tx) => learningPathRepository.countVocabularyReviewsSince(userId, range, tx))

    describe("正常系", () => {
      it("since より後に保存された答えだけを数える（since ちょうどは数えない。境界値）", async () => {
        const user = await insertReviewsAroundSince()

        expect(await countInTransaction(user.id, { since: SINCE, studyDate: "2026-12-04" })).toBe(1)
      })

      it("since が null なら study_date がその日の答えを数える", async () => {
        const user = await insertReviewsAroundSince()

        expect(await countInTransaction(user.id, { since: null, studyDate: "2026-12-04" })).toBe(3)
      })
    })

    describe("異常系", () => {
      it("答えが無ければ 0", async () => {
        const user = await insertAttemptUser()

        expect(await countInTransaction(user.id, { since: null, studyDate: "2026-12-04" })).toBe(0)
      })
    })
  })

  describe("findVocabularyReviewId", () => {
    describe("正常系", () => {
      it("(user_id, client_review_id) の答えの id を返す", async () => {
        const user = await insertAttemptUser()
        const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
        const review = await insertVocabularyReview(user.id, card.id)

        const found = await transactionRunner.run(async (tx) => learningPathRepository.findVocabularyReviewId(user.id, review.clientReviewId, tx))

        expect(found).toBe(review.id)
      })
    })

    describe("異常系", () => {
      it("無い答え・ほかのユーザーの答えなら null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        const otherCard = await insertVocabularyCard(other.id, { lemma: "opt out of" })
        const otherReview = await insertVocabularyReview(other.id, otherCard.id)

        const [missing, othersReview] = await transactionRunner.run(async (tx) => Promise.all([
          learningPathRepository.findVocabularyReviewId(user.id, crypto.randomUUID(), tx),
          learningPathRepository.findVocabularyReviewId(user.id, otherReview.clientReviewId, tx),
        ]))

        expect(missing).toBeNull()
        expect(othersReview).toBeNull()
      })
    })
  })
})

import {
  attemptAnswers,
  attemptWordLookups,
  createDrizzleClient,
  dictionaryEntries,
  eq,
  passageGlossaryEntries,
  readingAttempts,
} from "@repo/db"

import { env } from "../../src/env"
import { DrizzleReadingAttemptRepository } from "../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import {
  insertAttemptUser,
  insertGeneratedPassage,
  insertPassage,
  insertPassageContent,
  insertPassageDocument,
  insertPassageSource,
  insertPublishedPassage,
  insertReadingAttempt,
  insertSubmittedAttempt,
} from "../fixture/passage"
import { buildMissingReplicaUrl } from "../test-connection"

const brokenReplicaDb = createDrizzleClient({
  onError: () => undefined,
  replicaUrl: buildMissingReplicaUrl(env.DATABASE_URL),
  url: env.DATABASE_URL,
})

const readingAttemptRepository = new DrizzleReadingAttemptRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

/**
 * read replica に届かない client を使う同じ実装
 */
const brokenReplicaRepository = new DrizzleReadingAttemptRepository(brokenReplicaDb)

/**
 * ISO 8601 の文字列を Date にする
 */
const parseIsoDate = (iso: string): Date => new Date(iso)

const isOffsetTimeZoneSupported = (() => {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: "+0900" }).resolvedOptions().timeZone === "+09:00"
  } catch {
    return false
  }
})()

/**
 * 期限内の境目（これより後に開始した in_progress だけが期限内）
 */
const ALIVE_SINCE = parseIsoDate("2026-10-12T00:00:00.000Z")

/**
 * そのユーザーの挑戦の行を、repository を通さずに id の順に読む
 */
const selectAttemptsByUser = async (userId: number) =>
  testDb.select().from(readingAttempts).where(eq(readingAttempts.userId, userId)).orderBy(readingAttempts.id)

/**
 * 同じソース・同じ文書の公開中の問題を count 件入れ、入れた順に返す
 */
const insertPublishedPassages = async (count: number) => {
  const source = await insertPassageSource()
  const document = await insertPassageDocument(source.id)
  const publishedPassages = []
  for (let index = 0; index < count; index++) publishedPassages.push(await insertPublishedPassage(document.id))
  return publishedPassages
}

beforeEach(async () => {
  await cleanupTestData()
})

/**
 * 提出の値（markSubmitted の入力の attemptId 以外）
 */
const SUBMIT_VALUES = {
  correctCount: 2,
  elapsedSeconds: 175,
  isOvertime: false,
  listenedBlockCount: 1,
  questionCount: 3,
  studyDate: "2026-10-13",
  submittedAt: parseIsoDate("2026-10-12T15:30:00.123Z"),
  translatedBlockCount: 2,
  translatedQuestionCount: 1,
  wordLookupCount: 3,
}

/**
 * 設問・用語集つきの公開中の問題と、ユーザーと、その問題のそのユーザーの挑戦中を入れ、まとめて返す
 */
const setupInProgressAttempt = async () => {
  const generated = await insertGeneratedPassage({ publishedAt: parseIsoDate("2026-10-12T03:00:00.000Z"), status: "published" })
  const user = await insertAttemptUser()
  const attempt = await insertReadingAttempt(generated.passage.id, { startedAt: parseIsoDate("2026-10-12T15:27:00.000Z"), userId: user.id })
  return { ...generated, attempt, user }
}

/**
 * 挑戦で調べた単語の行を、repository を通さずに id の順に読む
 */
const selectWordLookups = async (attemptId: number) =>
  testDb.select().from(attemptWordLookups).where(eq(attemptWordLookups.attemptId, attemptId)).orderBy(attemptWordLookups.id)

/**
 * 挑戦の回答の行を、repository を通さずに id の順に読む
 */
const selectAnswers = async (attemptId: number) =>
  testDb.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId)).orderBy(attemptAnswers.id)

afterAll(async () => {
  await cleanupTestData()
  await brokenReplicaDb.$disconnect()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("ReadingAttemptRepository", () => {
  /**
   * 同じ問題の挑戦中は 1 つまで（reading_attempts_user_id_passage_id_in_progress_key）なので、同じ問題の前の挑戦は expired で入れる
   */
  describe("countNewPassagesStartedOn", () => {
    /**
     * 東京の 2026-10-15 12:00
     */
    const TOKYO_NOON = { now: parseIsoDate("2026-10-15T03:00:00.000Z"), timeZone: "Asia/Tokyo" }

    describe("正常系", () => {
      it("その日に始めた、前の日までに挑戦の無い問題を数える", async () => {
        const user = await insertAttemptUser()
        const [fresh, solvedBefore] = await insertPublishedPassages(2)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-15T01:00:00.000Z"), userId: user.id })
        await insertReadingAttempt(solvedBefore.id, { startedAt: parseIsoDate("2026-10-14T01:00:00.000Z"), status: "expired", userId: user.id })
        await insertReadingAttempt(solvedBefore.id, { startedAt: parseIsoDate("2026-10-15T02:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
      })

      it("同じ新しい問題をその日に 2 回始めても 1 問", async () => {
        const user = await insertAttemptUser()
        const [fresh] = await insertPublishedPassages(1)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-15T01:00:00.000Z"), status: "expired", userId: user.id })
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-15T02:30:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
      })

      it("状態（挑戦中・提出済み・期限切れ）を問わず数える", async () => {
        const user = await insertAttemptUser()
        const [inProgress, submitted, expired] = await insertPublishedPassages(3)
        await insertReadingAttempt(inProgress.id, { startedAt: parseIsoDate("2026-10-15T01:00:00.000Z"), userId: user.id })
        await insertSubmittedAttempt(submitted.id, user.id, 2, {
          startedAt: parseIsoDate("2026-10-15T02:00:00.000Z"),
          studyDate: "2026-10-15",
          submittedAt: parseIsoDate("2026-10-15T02:03:00.000Z"),
        })
        await insertReadingAttempt(expired.id, { startedAt: parseIsoDate("2026-10-15T02:30:00.000Z"), status: "expired", userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(3)
      })

      it("日はユーザーのタイムゾーンで決める（UTC の 10-14 15:30 は東京の 10-15 00:30）", async () => {
        const user = await insertAttemptUser()
        const [fresh] = await insertPublishedPassages(1)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-14T15:30:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-14T20:00:00.000Z"), timeZone: "UTC" })).toBe(1)
        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-14T03:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(0)
      })

      it("東京の 0 時ちょうどに始めた挑戦はその日に入り、1 ミリ秒前は前の日に入る", async () => {
        const user = await insertAttemptUser()
        const [startOfDay, endOfPreviousDay] = await insertPublishedPassages(2)
        await insertReadingAttempt(startOfDay.id, { startedAt: parseIsoDate("2026-10-14T15:00:00.000Z"), userId: user.id })
        await insertReadingAttempt(endOfPreviousDay.id, { startedAt: parseIsoDate("2026-10-14T14:59:59.999Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-14T03:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(1)
      })

      it("今が東京の 0 時ちょうどならその日を、1 ミリ秒前なら前の日を数える", async () => {
        const user = await insertAttemptUser()
        const [atMidnight, afterMidnight, beforeMidnight] = await insertPublishedPassages(3)
        await insertReadingAttempt(atMidnight.id, { startedAt: parseIsoDate("2026-10-14T15:00:00.000Z"), userId: user.id })
        await insertReadingAttempt(afterMidnight.id, { startedAt: parseIsoDate("2026-10-14T15:30:00.000Z"), userId: user.id })
        await insertReadingAttempt(beforeMidnight.id, { startedAt: parseIsoDate("2026-10-14T14:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-14T15:00:00.000Z"), timeZone: "Asia/Tokyo" })).toBe(2)
        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-14T14:59:59.999Z"), timeZone: "Asia/Tokyo" })).toBe(1)
      })

      it("夏時間の終わる日も、その地域の 1 日として数える（ロサンゼルスの 2026-11-01 は UTC の 07:00 から翌日の 08:00 まで）", async () => {
        const user = await insertAttemptUser()
        const [beforeShift, afterShift, nextDay] = await insertPublishedPassages(3)
        await insertReadingAttempt(beforeShift.id, { startedAt: parseIsoDate("2026-11-01T07:30:00.000Z"), userId: user.id })
        await insertReadingAttempt(afterShift.id, { startedAt: parseIsoDate("2026-11-02T07:30:00.000Z"), userId: user.id })
        await insertReadingAttempt(nextDay.id, { startedAt: parseIsoDate("2026-11-02T08:30:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-11-01T20:00:00.000Z"), timeZone: "America/Los_Angeles" })).toBe(2)
      })

      it("0 時が 2 回ある日は最初の 0 時から数える（America/Havana の 2025-11-02 は UTC の 04:00 から）", async () => {
        const user = await insertAttemptUser()
        const [fresh] = await insertPublishedPassages(1)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2025-11-02T04:30:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2025-11-02T06:30:00.000Z"), timeZone: "America/Havana" })).toBe(1)
      })

      it("オフセットの名前（+09:00）は東が正として読む（UTC の 12-04 15:30 は 12-05 00:30、10:00 は 12-04 19:00）", async () => {
        const user = await insertAttemptUser()
        const [today, yesterday] = await insertPublishedPassages(2)
        await insertReadingAttempt(today.id, { startedAt: parseIsoDate("2026-12-04T15:30:00.000Z"), userId: user.id })
        await insertReadingAttempt(yesterday.id, { startedAt: parseIsoDate("2026-12-04T10:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-12-04T16:00:00.000Z"), timeZone: "+09:00" })).toBe(1)
      })

      /**
       * Node 20 の Intl は +0900 を受けない（timezoneSchema も通さないので保存されない）
       */
      it.runIf(isOffsetTimeZoneSupported)("Intl が +09:00 に直す形（+0900）も東が正として読む", async () => {
        const user = await insertAttemptUser()
        const [today, yesterday] = await insertPublishedPassages(2)
        await insertReadingAttempt(today.id, { startedAt: parseIsoDate("2026-12-04T15:30:00.000Z"), userId: user.id })
        await insertReadingAttempt(yesterday.id, { startedAt: parseIsoDate("2026-12-04T10:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-12-04T16:00:00.000Z"), timeZone: "+0900" })).toBe(1)
      })

      it("Intl が受ける別名は Intl の正規の名前として読む（AET は Australia/Sydney。Postgres は AET を知らない）", async () => {
        const user = await insertAttemptUser()
        const [fresh] = await insertPublishedPassages(1)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-12-04T13:30:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-12-04T14:00:00.000Z"), timeZone: "AET" })).toBe(1)
      })

      it("Intl と Postgres で別の地域になる別名も Intl のとおりに読む（IST は Intl では Asia/Calcutta、Postgres ではイスラエル）", async () => {
        const user = await insertAttemptUser()
        const [fresh] = await insertPublishedPassages(1)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-12-04T19:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-12-04T22:30:00.000Z"), timeZone: "IST" })).toBe(1)
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの挑戦は数えない（ほかのユーザーの前の日の挑戦があっても新しい問題として数える）", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const [fresh, othersOnly] = await insertPublishedPassages(2)
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-14T01:00:00.000Z"), userId: otherUser.id })
        await insertReadingAttempt(fresh.id, { startedAt: parseIsoDate("2026-10-15T01:00:00.000Z"), userId: user.id })
        await insertReadingAttempt(othersOnly.id, { startedAt: parseIsoDate("2026-10-15T01:00:00.000Z"), userId: otherUser.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(1)
      })

      it("その日に始めた挑戦が無ければ 0", async () => {
        const user = await insertAttemptUser()
        const [passage] = await insertPublishedPassages(1)
        await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-14T01:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.countNewPassagesStartedOn(user.id, TOKYO_NOON)).toBe(0)
      })
    })
  })

  describe("hasAttempted", () => {
    describe("正常系", () => {
      it.each([
        ["挑戦中", "in_progress"],
        ["提出済み", "submitted"],
        ["期限切れ", "expired"],
      ] as const)("その問題の%sの挑戦があれば true", async (_label, status) => {
        const user = await insertAttemptUser()
        const [passage] = await insertPublishedPassages(1)
        if (status === "submitted") await insertSubmittedAttempt(passage.id, user.id, 2)
        else await insertReadingAttempt(passage.id, { status, userId: user.id })

        expect(await readingAttemptRepository.hasAttempted(user.id, passage.id)).toBe(true)
      })
    })

    describe("異常系", () => {
      it("その問題に挑戦が無ければ false（ほかの問題の挑戦と、ほかのユーザーのその問題の挑戦は見ない）", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const [passage, otherPassage] = await insertPublishedPassages(2)
        await insertReadingAttempt(otherPassage.id, { userId: user.id })
        await insertReadingAttempt(passage.id, { userId: otherUser.id })

        expect(await readingAttemptRepository.hasAttempted(user.id, passage.id)).toBe(false)
      })
    })
  })

  describe("createInProgress", () => {
    describe("正常系", () => {
      it("挑戦中の挑戦を作って返す", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()

        const created = await readingAttemptRepository.createInProgress({
          passageId: passage.id,
          startedAt: parseIsoDate("2026-10-12T10:00:00.123Z"),
          timeLimitSeconds: 240,
          userId: user.id,
        })

        expect(created).toEqual({
          id: expect.any(Number),
          correctCount: null,
          elapsedSeconds: null,
          isOvertime: null,
          listenedBlockCount: 0,
          passageId: passage.id,
          questionCount: null,
          startedAt: parseIsoDate("2026-10-12T10:00:00.123Z"),
          status: "in_progress",
          studyDate: null,
          submittedAt: null,
          timeLimitSeconds: 240,
          translatedBlockCount: 0,
          translatedQuestionCount: 0,
          userId: user.id,
          wordLookupCount: 0,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
        const rows = await selectAttemptsByUser(user.id)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({ id: created?.id, passageId: passage.id, status: "in_progress", timeLimitSeconds: 240 })
      })

      it("同じ問題に期限切れ・提出済みしか無ければ作れる。他人の挑戦中・別の問題の挑戦中があっても作れる", async () => {
        const [passage, otherPassage] = await insertPublishedPassages(2)
        const user = await insertAttemptUser()
        await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), status: "expired", userId: user.id })
        await insertSubmittedAttempt(passage.id, user.id, 3)
        await insertReadingAttempt(passage.id)
        await insertReadingAttempt(otherPassage.id, { userId: user.id })

        const created = await readingAttemptRepository.createInProgress({
          passageId: passage.id,
          startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"),
          timeLimitSeconds: 180,
          userId: user.id,
        })

        expect(created).toMatchObject({ passageId: passage.id, status: "in_progress", userId: user.id })
        expect(await selectAttemptsByUser(user.id)).toHaveLength(4)
      })
    })

    describe("異常系", () => {
      it("同じユーザー・同じ問題の挑戦中があれば（期限を問わず）作らずに null を返す", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const existing = await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), userId: user.id })

        const created = await readingAttemptRepository.createInProgress({
          passageId: passage.id,
          startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"),
          timeLimitSeconds: 180,
          userId: user.id,
        })

        expect(created).toBeNull()
        const rows = await selectAttemptsByUser(user.id)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({ id: existing.id, status: "in_progress" })
      })
    })
  })

  describe("expireStale", () => {
    describe("正常系", () => {
      it("そのユーザーの started_at <= aliveSince の挑戦中だけを expired にし、件数を返す（境界値: ちょうど aliveSince は更新、1 ミリ秒後は残す）", async () => {
        const [passage, otherPassage, thirdPassage] = await insertPublishedPassages(3)
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const atBoundary = await insertReadingAttempt(passage.id, { startedAt: ALIVE_SINCE, userId: user.id })
        const older = await insertReadingAttempt(otherPassage.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), userId: user.id })
        const alive = await insertReadingAttempt(thirdPassage.id, { startedAt: parseIsoDate("2026-10-12T00:00:00.001Z"), userId: user.id })
        const submitted = await insertSubmittedAttempt(passage.id, user.id, 3, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z") })
        const othersStale = await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), userId: otherUser.id })

        const count = await readingAttemptRepository.expireStale(user.id, ALIVE_SINCE)

        expect(count).toBe(2)
        const statusById = new Map(
          [...(await selectAttemptsByUser(user.id)), ...(await selectAttemptsByUser(otherUser.id))].map((row) => [row.id, row.status]),
        )
        expect(Object.fromEntries(statusById)).toEqual({
          [atBoundary.id]: "expired",
          [older.id]: "expired",
          [alive.id]: "in_progress",
          [submitted.id]: "submitted",
          [othersStale.id]: "in_progress",
        })
      })

      it("対象が無ければ 0 を返す", async () => {
        const user = await insertAttemptUser()

        expect(await readingAttemptRepository.expireStale(user.id, ALIVE_SINCE)).toBe(0)
      })
    })
  })

  describe("findByIdForUser", () => {
    describe("正常系", () => {
      it.each([
        ["in_progress"],
        ["expired"],
      ] as const)("自分の %s の挑戦を返す", async (status) => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const attempt = await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), status, userId: user.id })

        expect(await readingAttemptRepository.findByIdForUser(attempt.id, user.id)).toMatchObject({
          id: attempt.id,
          passageId: passage.id,
          startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"),
          status,
          userId: user.id,
        })
      })

      it("自分の提出済みの挑戦は study_date を YYYY-MM-DD で返す", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const attempt = await insertSubmittedAttempt(passage.id, user.id, 2)

        expect(await readingAttemptRepository.findByIdForUser(attempt.id, user.id)).toMatchObject({
          correctCount: 2,
          status: "submitted",
          studyDate: "2026-10-12",
        })
      })
    })

    describe("異常系", () => {
      it("他人の挑戦・存在しない ID は null を返す", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const othersAttempt = await insertReadingAttempt(passage.id)

        expect(await readingAttemptRepository.findByIdForUser(othersAttempt.id, user.id)).toBeNull()
        expect(await readingAttemptRepository.findByIdForUser(999999, user.id)).toBeNull()
      })
    })
  })

  describe("findAliveInProgress", () => {
    describe("正常系", () => {
      it("aliveSince より後に開始した、そのユーザーのその問題の挑戦中を返す（境界値: 1 ミリ秒後）", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const attempt = await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-12T00:00:00.001Z"), userId: user.id })

        const found = await readingAttemptRepository.findAliveInProgress(user.id, passage.id, ALIVE_SINCE)

        expect(found).toEqual({
          id: attempt.id,
          correctCount: null,
          elapsedSeconds: null,
          isOvertime: null,
          listenedBlockCount: 0,
          passageId: passage.id,
          questionCount: null,
          startedAt: parseIsoDate("2026-10-12T00:00:00.001Z"),
          status: "in_progress",
          studyDate: null,
          submittedAt: null,
          timeLimitSeconds: 180,
          translatedBlockCount: 0,
          translatedQuestionCount: 0,
          userId: user.id,
          wordLookupCount: 0,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })
    })

    describe("異常系", () => {
      it("ちょうど aliveSince に開始した挑戦中は期限切れとして null を返す（境界値）", async () => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        await insertReadingAttempt(passage.id, { startedAt: ALIVE_SINCE, userId: user.id })

        expect(await readingAttemptRepository.findAliveInProgress(user.id, passage.id, ALIVE_SINCE)).toBeNull()
      })

      it("提出済み・期限切れ・他人の挑戦中・別の問題の挑戦中しか無ければ null を返す", async () => {
        const [passage, otherPassage] = await insertPublishedPassages(2)
        const user = await insertAttemptUser()
        await insertSubmittedAttempt(passage.id, user.id, 3, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), status: "expired", userId: user.id })
        await insertReadingAttempt(passage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(otherPassage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.findAliveInProgress(user.id, passage.id, ALIVE_SINCE)).toBeNull()
      })
    })
  })

  describe("findAliveInProgressByUser", () => {
    describe("正常系", () => {
      it("そのユーザーの期限内の挑戦中を、問題の状態を問わず started_at → id の昇順（先に期限が切れる順）に、問題の題と設問の数と一緒に返す", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const published = await insertPublishedPassage(document.id, { title: "Published passage" })
        const { questions: publishedQuestions } = await insertPassageContent(published.id)
        const unpublished = await insertPassage(document.id, { status: "draft", title: "Unpublished passage" })
        const incomplete = await insertPassage(document.id, { publishedAt: null, status: "published", title: "Incomplete passage" })
        const user = await insertAttemptUser()
        const later = await insertReadingAttempt(published.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), userId: user.id })
        const earlier = await insertReadingAttempt(unpublished.id, { startedAt: parseIsoDate("2026-10-12T00:00:00.001Z"), userId: user.id })
        const sameStart = await insertReadingAttempt(incomplete.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), userId: user.id })

        const found = await readingAttemptRepository.findAliveInProgressByUser(user.id, ALIVE_SINCE)

        expect(found).toEqual([
          { id: earlier.id, passageId: unpublished.id, passageTitle: "Unpublished passage", questionCount: 0, startedAt: parseIsoDate("2026-10-12T00:00:00.001Z") },
          {
            id: later.id,
            passageId: published.id,
            passageTitle: "Published passage",
            questionCount: publishedQuestions.length,
            startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"),
          },
          { id: sameStart.id, passageId: incomplete.id, passageTitle: "Incomplete passage", questionCount: 0, startedAt: parseIsoDate("2026-10-12T10:00:00.000Z") },
        ])
      })
    })

    describe("異常系", () => {
      it("ちょうど aliveSince に開始した挑戦中・提出済み・期限切れの状態・他人の挑戦中・難易度の無い問題の挑戦中は返さない（境界値）", async () => {
        const [passage, otherPassage, thirdPassage, fourthPassage] = await insertPublishedPassages(4)
        const noDifficulty = await insertPassage(passage.sourceDocumentId, { difficulty: null, status: "published" })
        const user = await insertAttemptUser()
        await insertReadingAttempt(passage.id, { startedAt: ALIVE_SINCE, userId: user.id })
        await insertSubmittedAttempt(otherPassage.id, user.id, 3, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(thirdPassage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), status: "expired", userId: user.id })
        await insertReadingAttempt(fourthPassage.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(noDifficulty.id, { startedAt: parseIsoDate("2026-10-12T10:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.findAliveInProgressByUser(user.id, ALIVE_SINCE)).toEqual([])
      })
    })
  })

  describe("summarizeByPassageIds", () => {
    describe("正常系", () => {
      it("提出済みの数と最高正答数、期限内の挑戦中の ID を問題ごとに passageId の昇順で返す", async () => {
        const [submitted, inProgressOnly, expiredOnly, notRequested] = await insertPublishedPassages(4)
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        await insertSubmittedAttempt(submitted.id, user.id, 2)
        await insertSubmittedAttempt(submitted.id, user.id, 3)
        await insertSubmittedAttempt(submitted.id, otherUser.id, 4, { questionCount: 4 })
        const resumed = await insertReadingAttempt(submitted.id, { startedAt: parseIsoDate("2026-10-12T12:00:00.000Z"), userId: user.id })
        const alive = await insertReadingAttempt(inProgressOnly.id, { startedAt: parseIsoDate("2026-10-12T00:00:00.001Z"), userId: user.id })
        await insertReadingAttempt(expiredOnly.id, { startedAt: ALIVE_SINCE, userId: user.id })
        await insertReadingAttempt(expiredOnly.id, { startedAt: parseIsoDate("2026-10-01T00:00:00.000Z"), status: "expired", userId: user.id })
        await insertSubmittedAttempt(notRequested.id, user.id, 1)

        const summaries = await readingAttemptRepository.summarizeByPassageIds(
          user.id,
          [inProgressOnly.id, expiredOnly.id, submitted.id],
          ALIVE_SINCE,
        )

        expect(summaries).toEqual([
          { attemptCount: 2, bestCorrectCount: 3, inProgressAttemptId: resumed.id, passageId: submitted.id },
          { attemptCount: 0, bestCorrectCount: null, inProgressAttemptId: alive.id, passageId: inProgressOnly.id },
        ])
      })

      it("問題の ID が空なら空配列を返す", async () => {
        const user = await insertAttemptUser()

        expect(await readingAttemptRepository.summarizeByPassageIds(user.id, [], ALIVE_SINCE)).toEqual([])
      })
    })
  })

  describe("markSubmitted", () => {
    describe("正常系", () => {
      it("tx の中で in_progress の挑戦を submitted にして採点結果と時間を書き、更新後の挑戦を返す", async () => {
        const { attempt, passage, user } = await setupInProgressAttempt()

        const submitted = await transactionRunner.run(async (tx) =>
          readingAttemptRepository.markSubmitted({ ...SUBMIT_VALUES, attemptId: attempt.id }, tx))

        expect(submitted).toEqual({
          id: attempt.id,
          ...SUBMIT_VALUES,
          passageId: passage.id,
          startedAt: parseIsoDate("2026-10-12T15:27:00.000Z"),
          status: "submitted",
          timeLimitSeconds: 180,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
        const [row] = await selectAttemptsByUser(user.id)
        expect(row).toMatchObject({ ...SUBMIT_VALUES, id: attempt.id, status: "submitted" })
      })

      it("tx を渡さなくても更新できる", async () => {
        const { attempt, user } = await setupInProgressAttempt()

        const submitted = await readingAttemptRepository.markSubmitted({ ...SUBMIT_VALUES, attemptId: attempt.id })

        expect(submitted).toMatchObject({ id: attempt.id, status: "submitted", studyDate: "2026-10-13" })
        expect((await selectAttemptsByUser(user.id))[0]).toMatchObject({ status: "submitted" })
      })
    })

    describe("異常系", () => {
      it.each([
        ["submitted"],
        ["expired"],
      ] as const)("%s の挑戦は更新せずに null を返す", async (status) => {
        const [passage] = await insertPublishedPassages(1)
        const user = await insertAttemptUser()
        const attempt = status === "submitted"
          ? await insertSubmittedAttempt(passage.id, user.id, 1)
          : await insertReadingAttempt(passage.id, { status, userId: user.id })

        const submitted = await readingAttemptRepository.markSubmitted({ ...SUBMIT_VALUES, attemptId: attempt.id })

        expect(submitted).toBeNull()
        const [row] = await selectAttemptsByUser(user.id)
        expect(row).toMatchObject({ correctCount: attempt.correctCount, status, studyDate: attempt.studyDate })
      })

      it("存在しない挑戦は null を返す", async () => {
        expect(await readingAttemptRepository.markSubmitted({ ...SUBMIT_VALUES, attemptId: 999999 })).toBeNull()
      })
    })
  })

  describe("insertAnswers / findAnswersByAttemptId", () => {
    describe("正常系", () => {
      it("tx の中で回答をまとめて保存し、その挑戦の回答だけを id の昇順で読める", async () => {
        const { attempt, passage, questions, user } = await setupInProgressAttempt()
        const otherAttempt = await insertReadingAttempt(passage.id)
        const answers = questions.map((question, index) => ({
          attemptId: attempt.id,
          isCorrect: index === 0,
          questionId: question.id,
          selectedChoiceIndex: index === 2 ? null : index,
        }))

        await transactionRunner.run(async (tx) => readingAttemptRepository.insertAnswers(answers, tx))
        await readingAttemptRepository.insertAnswers([{ attemptId: otherAttempt.id, isCorrect: true, questionId: questions[0].id, selectedChoiceIndex: 1 }])

        const found = await readingAttemptRepository.findAnswersByAttemptId(attempt.id)
        expect(found).toEqual(
          answers.map((answer) => ({ id: expect.any(Number), ...answer, createdAt: expect.any(Date), updatedAt: expect.any(Date) })),
        )
        expect(found.map((answer) => answer.id)).toEqual([...found.map((answer) => answer.id)].sort((left, right) => left - right))
        expect(await selectAnswers(attempt.id)).toHaveLength(3)
        expect(user.id).toBe(attempt.userId)
      })

      it("空配列なら何もせず例外にならない", async () => {
        const { attempt } = await setupInProgressAttempt()

        await expect(readingAttemptRepository.insertAnswers([])).resolves.toBeUndefined()
        expect(await readingAttemptRepository.findAnswersByAttemptId(attempt.id)).toEqual([])
      })
    })
  })

  describe("insertWordLookups / findWordLookupsWithMeaning", () => {
    describe("正常系", () => {
      it("調べた単語を保存し、用語集は文脈での意味、辞書は辞書の意味を引いて id の昇順で返す。辞書に無い語は null", async () => {
        const { attempt, glossary, passage, user } = await setupInProgressAttempt()
        const otherAttempt = await insertReadingAttempt(passage.id, { userId: user.id, status: "expired" })
        await testDb.insert(dictionaryEntries).values([
          { headword: "effect", meaningJa: "結果、効果" },
          { headword: "stay in sync with", meaningJa: "辞書の意味（用語集の語は使わない）" },
        ])
        const common = { attemptId: attempt.id, passageId: passage.id, userId: user.id }
        const lookups = [
          { ...common, glossaryEntryId: glossary[0].id, lemma: "stay in sync with", source: "glossary" as const, surface: "stay in sync with" },
          { ...common, glossaryEntryId: null, lemma: "effect", source: "dictionary" as const, surface: "Effects" },
          { ...common, glossaryEntryId: null, lemma: "xyzzy", source: "dictionary" as const, surface: "xyzzy" },
        ]

        await transactionRunner.run(async (tx) => readingAttemptRepository.insertWordLookups(lookups, tx))
        await readingAttemptRepository.insertWordLookups([
          { ...common, attemptId: otherAttempt.id, glossaryEntryId: null, lemma: "effect", source: "dictionary", surface: "effect" },
        ])

        expect(await readingAttemptRepository.findWordLookupsWithMeaning(attempt.id)).toEqual([
          { id: expect.any(Number), ...lookups[0], meaningJa: "〜と同期した状態を保つ", createdAt: expect.any(Date), updatedAt: expect.any(Date) },
          { id: expect.any(Number), ...lookups[1], meaningJa: "結果、効果", createdAt: expect.any(Date), updatedAt: expect.any(Date) },
          { id: expect.any(Number), ...lookups[2], meaningJa: null, createdAt: expect.any(Date), updatedAt: expect.any(Date) },
        ])
        expect(await selectWordLookups(attempt.id)).toHaveLength(3)
      })

      it("用語集の項目が消された単語は glossaryEntryId と意味が null になる", async () => {
        const { attempt, glossary, passage, user } = await setupInProgressAttempt()
        await readingAttemptRepository.insertWordLookups([
          {
            attemptId: attempt.id,
            glossaryEntryId: glossary[0].id,
            lemma: "stay in sync with",
            passageId: passage.id,
            source: "glossary",
            surface: "stay in sync with",
            userId: user.id,
          },
        ])
        await testDb.delete(passageGlossaryEntries).where(eq(passageGlossaryEntries.id, glossary[0].id))

        expect(await readingAttemptRepository.findWordLookupsWithMeaning(attempt.id)).toEqual([
          expect.objectContaining({ glossaryEntryId: null, lemma: "stay in sync with", meaningJa: null, source: "glossary" }),
        ])
      })

      it("空配列なら何もせず例外にならない", async () => {
        const { attempt } = await setupInProgressAttempt()

        await expect(readingAttemptRepository.insertWordLookups([])).resolves.toBeUndefined()
        expect(await readingAttemptRepository.findWordLookupsWithMeaning(attempt.id)).toEqual([])
      })
    })
  })

  describe("read replica と primary の振り分け", () => {
    describe("正常系", () => {
      it("fromPrimary: true の読み取りは read replica を通さずに primary から読む（replica に届かない接続先を設定しても読める）", async () => {
        const { attempt, passage, questions, user } = await setupInProgressAttempt()
        await readingAttemptRepository.insertAnswers([
          { attemptId: attempt.id, isCorrect: true, questionId: questions[0].id, selectedChoiceIndex: 1 },
        ])
        await readingAttemptRepository.insertWordLookups([
          { attemptId: attempt.id, glossaryEntryId: null, lemma: "effect", passageId: passage.id, source: "dictionary", surface: "effect", userId: user.id },
        ])
        const primary = { fromPrimary: true }

        expect(await brokenReplicaRepository.findAliveInProgress(user.id, passage.id, ALIVE_SINCE, primary)).toMatchObject({ id: attempt.id })
        expect(await brokenReplicaRepository.findByIdForUser(attempt.id, user.id, primary)).toMatchObject({ id: attempt.id })
        expect(await brokenReplicaRepository.findAnswersByAttemptId(attempt.id, primary)).toHaveLength(1)
        expect(await brokenReplicaRepository.findWordLookupsWithMeaning(attempt.id, primary)).toHaveLength(1)
        expect(await brokenReplicaRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-13T03:00:00.000Z"), timeZone: "Asia/Tokyo" }, primary)).toBe(1)
        expect(await brokenReplicaRepository.hasAttempted(user.id, passage.id, primary)).toBe(true)
      })
    })

    describe("異常系", () => {
      it("fromPrimary を付けない読み取りは read replica から読む（replica に届かないので失敗する）", async () => {
        const { attempt, passage, user } = await setupInProgressAttempt()

        await expect(brokenReplicaRepository.findAliveInProgress(user.id, passage.id, ALIVE_SINCE)).rejects.toThrow()
        await expect(brokenReplicaRepository.findByIdForUser(attempt.id, user.id)).rejects.toThrow()
        await expect(brokenReplicaRepository.countNewPassagesStartedOn(user.id, { now: parseIsoDate("2026-10-13T03:00:00.000Z"), timeZone: "Asia/Tokyo" })).rejects.toThrow()
        await expect(brokenReplicaRepository.hasAttempted(user.id, passage.id)).rejects.toThrow()
      })
    })
  })
})

import request from "supertest"

import { asc, eq, learningPathCompletions } from "@repo/db"

import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { answerSectionCorrectly, CORRECT_ANSWERS, createGrammarProgressTestApp } from "./app"

const eventTracker = new FakeEventTracker()

const app = createGrammarProgressTestApp({ eventTracker })

/**
 * 節 sectionKey の完了の API を、学習時間 20 秒・clientActivityId で呼ぶ
 */
const completeSection = async (token: string, sectionKey: string, clientActivityId: string) =>
  request(app)
    .post(`/api/grammar-progress/sections/${sectionKey}/complete`)
    .set("Authorization", `Bearer ${token}`)
    .send({ active_seconds: 20, client_activity_id: clientActivityId })

/**
 * 章 alpha の章末テストに、3 問とも 0 番（正解）を選んだ答えを提出する
 */
const submitAlphaTest = async (token: string, clientActivityId: string) =>
  request(app)
    .post("/api/grammar-progress/tests/alpha")
    .set("Authorization", `Bearer ${token}`)
    .send({
      active_seconds: 300,
      answers: ["q-1", "q-2", "q-3"].map((key) => ({ answer: { choice_index: 0, type: "choice" }, exercise_key: key })),
      client_activity_id: clientActivityId,
    })

/**
 * tileKeys のマスの演出を見たことを、学習パスの API に送る
 */
const acknowledgeCelebrations = async (token: string, tileKeys: string[]) =>
  request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: tileKeys })

/**
 * ユーザーの学習パスの埋めたマスの、マスのキーと演出を見た日時を id の順に読む
 */
const selectPathRows = async (userId: number) =>
  testDb
    .select({ celebratedAt: learningPathCompletions.celebratedAt, tileKey: learningPathCompletions.tileKey })
    .from(learningPathCompletions)
    .where(eq(learningPathCompletions.userId, userId))
    .orderBy(asc(learningPathCompletions.id))

/**
 * ユニット alpha のマスを埋めたときに送られる path_tile_completed のイベントを作る
 */
const buildTileEvent = (userId: number, activity: string, tileKey: string, tileKind: string) => ({
  name: "path_tile_completed",
  properties: { activity, tile_key: tileKey, tile_kind: tileKind, unit_key: "alpha" },
  source: "api",
  userId,
})

beforeEach(async () => {
  await cleanupTestData()
  eventTracker.inputs.length = 0
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("学習パスの行動イベント", () => {
  describe("正常系", () => {
    it("現在地の節を完了すると path_tile_completed、演出を見たと送ると path_celebration_viewed を 1 回ずつ送る", async () => {
      const { token, user } = await createTestUser()
      await answerSectionCorrectly(app, token, "alpha.one")

      expect((await completeSection(token, "alpha.one", crypto.randomUUID())).status).toBe(200)
      expect((await acknowledgeCelebrations(token, ["alpha.one"])).status).toBe(204)

      expect(eventTracker.inputs).toEqual([
        buildTileEvent(user.id, "grammar_section_completion", "alpha.one", "grammar_section"),
        { name: "path_celebration_viewed", properties: { tile_key: "alpha.one" }, source: "api", userId: user.id },
      ])
      expect(await selectPathRows(user.id)).toEqual([{ celebratedAt: expect.any(Date), tileKey: "alpha.one" }])
    })

    it("棚で先に終えていた節は activity が auto で続けて送り、章末テストでユニットを終えると path_unit_completed を 1 回送る", async () => {
      const { token, user } = await createTestUser()
      await answerSectionCorrectly(app, token, "alpha.two")
      expect((await completeSection(token, "alpha.two", crypto.randomUUID())).status).toBe(200)
      await answerSectionCorrectly(app, token, "alpha.one")
      expect((await completeSection(token, "alpha.one", crypto.randomUUID())).status).toBe(200)

      expect((await submitAlphaTest(token, crypto.randomUUID())).status).toBe(200)

      expect(eventTracker.inputs).toEqual([
        buildTileEvent(user.id, "grammar_section_completion", "alpha.one", "grammar_section"),
        buildTileEvent(user.id, "auto", "alpha.two", "grammar_section"),
        buildTileEvent(user.id, "grammar_test_submission", "alpha.test", "grammar_test"),
        { name: "path_unit_completed", properties: { unit_key: "alpha" }, source: "api", userId: user.id },
      ])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の完了・採点の再送と、同じ演出の 2 回目では、イベントを増やさない", async () => {
      const { token, user } = await createTestUser()
      await answerSectionCorrectly(app, token, "alpha.one")
      await answerSectionCorrectly(app, token, "alpha.two")
      const alphaOneId = crypto.randomUUID()
      const alphaTwoId = crypto.randomUUID()
      const testId = crypto.randomUUID()

      for (const send of [
        async () => completeSection(token, "alpha.one", alphaOneId),
        async () => completeSection(token, "alpha.one", alphaOneId),
        async () => completeSection(token, "alpha.two", alphaTwoId),
        async () => submitAlphaTest(token, testId),
        async () => submitAlphaTest(token, testId),
        async () => acknowledgeCelebrations(token, ["alpha.one", "alpha.test"]),
        async () => acknowledgeCelebrations(token, ["alpha.one", "alpha.test"]),
      ]) {
        expect((await send()).status).toBeLessThan(300)
      }

      const summaries = eventTracker.inputs.map((input) => [input.name, String(input.properties?.tile_key ?? input.properties?.unit_key)])
      expect(summaries).toHaveLength(6)
      expect(summaries.slice(0, 4)).toEqual([
        ["path_tile_completed", "alpha.one"],
        ["path_tile_completed", "alpha.two"],
        ["path_tile_completed", "alpha.test"],
        ["path_unit_completed", "alpha"],
      ])
      /**
       * 演出を見たイベントは UPDATE ... RETURNING の行の順に送るので、行の順は決まっていない
       */
      expect(summaries.slice(4).sort(([, a], [, b]) => a.localeCompare(b))).toEqual([
        ["path_celebration_viewed", "alpha.one"],
        ["path_celebration_viewed", "alpha.test"],
      ])
      expect(eventTracker.inputs.every((input) => input.userId === user.id)).toBe(true)
      expect(await selectPathRows(user.id)).toEqual([
        { celebratedAt: expect.any(Date), tileKey: "alpha.one" },
        { celebratedAt: null, tileKey: "alpha.two" },
        { celebratedAt: expect.any(Date), tileKey: "alpha.test" },
      ])
    })

    it("条件を満たさない完了（409）ではイベントを送らない", async () => {
      const { token, user } = await createTestUser()
      await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...CORRECT_ANSWERS[0], active_seconds: 30, client_activity_id: crypto.randomUUID() })

      const res = await completeSection(token, "alpha.one", crypto.randomUUID())

      expect(res.status).toBe(409)
      expect(eventTracker.inputs).toEqual([])
      expect(await selectPathRows(user.id)).toEqual([])
    })
  })
})

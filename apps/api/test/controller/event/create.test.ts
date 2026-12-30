import request from "supertest"

import { logger } from "@repo/logger"

import { EventCreateController } from "../../../src/controller/event/create"
import { eventRouter } from "../../../src/routes/event-router"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "../setup"

const eventTracker = new FakeEventTracker()

const app = createTestApp()
app.use("/api/events", eventRouter({ create: new EventCreateController(eventTracker) }))
attachUnhandledExceptionHandler(app)

beforeEach(async () => {
  await cleanupTestData()
  eventTracker.inputs.length = 0
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

/**
 * POST /api/events に送る、今の時刻に起きた行動イベント（plan_page_viewed）を作る。overrides で項目を上書きする
 */
const buildEvent = (overrides: Record<string, unknown> = {}) => ({
  name: "plan_page_viewed",
  occurredAt: new Date().toISOString(),
  properties: { from: "avatar_menu" },
  ...overrides,
})

describe("POST /api/events", () => {
  describe("正常系", () => {
    it("イベントを受理して accepted に件数を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent(), buildEvent({ name: "upsell_click" })] })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ accepted: 2 })
    })

    it("web が送る Pro の案内のイベント（upsell_impression・upsell_click）を、値ごと受理する", async () => {
      const { token } = await createTestUser()
      const properties = { feature: "daily_new_passage_limit", surface: "daily_limit_wall" }

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ name: "upsell_impression", properties }), buildEvent({ name: "upsell_click", properties: { ...properties, cta: "plan_page" } })] })

      expect(res.status).toBe(200)
      expect(eventTracker.inputs.map(({ name, properties: sent }) => ({ name, properties: sent }))).toEqual([
        { name: "upsell_impression", properties },
        { name: "upsell_click", properties: { ...properties, cta: "plan_page" } },
      ])
    })

    it("web が送るプランの画面を開いたイベント（plan_page_viewed）を、値ごと受理する", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ name: "plan_page_viewed", properties: { from: "avatar_menu" } })] })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ accepted: 1 })
      expect(eventTracker.inputs.map(({ name, properties }) => ({ name, properties }))).toEqual([
        { name: "plan_page_viewed", properties: { from: "avatar_menu" } },
      ])
    })

    it("web が送る広告の枠のイベント（ad_impression・ad_click・ad_dismissed・ad_unfilled）を、値ごと受理する", async () => {
      const { token } = await createTestUser()
      const properties = { creative_id: "pro_unlimited_passages", page: "/passages", placement: "list_inline", source_id: "house" }
      const events = [
        { name: "ad_impression", properties },
        { name: "ad_click", properties },
        { name: "ad_dismissed", properties },
        { name: "ad_unfilled", properties: { placement: "list_inline", tried: "house" } },
      ]

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: events.map(event => buildEvent(event)) })

      expect(res.status).toBe(200)
      expect(eventTracker.inputs.map(({ name, properties: sent }) => ({ name, properties: sent }))).toEqual(events)
    })

    it("受け取った配列を 1 回の trackAll でまとめて渡す", async () => {
      const { token, user } = await createTestUser()

      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent(), buildEvent(), buildEvent()] })

      expect(eventTracker.inputs).toHaveLength(3)
      expect(eventTracker.inputs.every((i) => i.userId === user.id)).toBe(true)
    })

    it("occurredAt が範囲の中（30 秒前）なら、そのまま EventTracker に渡し、warn のログを出さない", async () => {
      const warnSpy = vi.spyOn(logger, "warn")
      const { token } = await createTestUser()
      const occurredAt = new Date(Date.now() - 30 * 1000)

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ occurredAt: occurredAt.toISOString() })] })

      expect(res.status).toBe(200)
      expect(eventTracker.inputs[0]?.occurredAt).toEqual(occurredAt)
      expect(warnSpy).not.toHaveBeenCalled()
    })

    it.each([
      ["2 時間前", () => new Date(Date.now() - 2 * 60 * 60 * 1000)],
      ["10 分後", () => new Date(Date.now() + 10 * 60 * 1000)],
      ["1800 年", () => new Date("1800-01-01T00:00:00.000Z")],
    ])("occurredAt が範囲の外（%s）なら、400 にせず受け取った時刻を渡して件数を warn のログに出し、同じリクエストのほかのイベントも渡す", async (_label, buildOccurredAt) => {
      const warnSpy = vi.spyOn(logger, "warn")
      const { token } = await createTestUser()
      const inRangeOccurredAt = new Date(Date.now() - 30 * 1000)

      const requestedAt = new Date()
      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({
          events: [
            buildEvent({ occurredAt: buildOccurredAt().toISOString() }),
            buildEvent({ occurredAt: inRangeOccurredAt.toISOString() }),
          ],
        })
      const respondedAt = new Date()

      expect(res.status).toBe(200)
      expect(eventTracker.inputs).toHaveLength(2)
      const outOfRangeEventOccurredAtMs = eventTracker.inputs[0]?.occurredAt?.getTime()
      expect(outOfRangeEventOccurredAtMs).toBeGreaterThanOrEqual(requestedAt.getTime())
      expect(outOfRangeEventOccurredAtMs).toBeLessThanOrEqual(respondedAt.getTime())
      expect(eventTracker.inputs[1]?.occurredAt).toEqual(inRangeOccurredAt)
      expect(warnSpy).toHaveBeenCalledWith(expect.any(String), { count: 1 })
    })

    // クライアントが他人の ID を名乗れないことを確かめる
    it("ボディに userId を混ぜても無視し、認証済みユーザーの ID を使う", async () => {
      const { token, user } = await createTestUser()

      await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ userId: 99999 })] })

      expect(eventTracker.inputs[0]?.userId).toBe(user.id)
    })
  })

  describe("異常系", () => {
    it("認証なしの場合 401 を返す", async () => {
      const res = await request(app).post("/api/events").send({ events: [buildEvent()] })

      expect(res.status).toBe(401)
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it("イベントが 0 件の場合 400 を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [] })

      expect(res.status).toBe(400)
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it("イベントが 50 件を超える場合 400 を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: Array.from({ length: 51 }, () => buildEvent()) })

      expect(res.status).toBe(400)
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it("定義されていないイベント名の場合 400 を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ name: "unknown_event" })] })

      expect(res.status).toBe(400)
      expect(eventTracker.inputs).toHaveLength(0)
    })

    it.each(["path_tile_completed", "streak_rescue_used", "user_logged_in"])("server が記録するイベント名（%s）の場合 400 を返す", async (name) => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/events")
        .set("Authorization", `Bearer ${token}`)
        .send({ events: [buildEvent({ name })] })

      expect(res.status).toBe(400)
      expect(eventTracker.inputs).toHaveLength(0)
    })
  })
})

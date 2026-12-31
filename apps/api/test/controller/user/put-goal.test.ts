import request from "supertest"

import { eq, userGoals } from "@repo/db"
import { STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "@repo/domain"

import { UserPutGoalController } from "../../../src/controller/user/put-goal"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { userRouter } from "../../../src/routes/user-router"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/user",
  userRouter({ putGoal: new UserPutGoalController(
    { userGoalRepository: new DrizzleUserGoalRepository(testDb), userRepository: new DrizzleUserRepository(testDb) },
  ) }),
)
attachUnhandledExceptionHandler(app)

const EVERY_DAY = [...STUDY_WEEKDAYS]

const VALID_BODY = {
  goal_text: "英語の公式ドキュメントを辞書なしで読めるようになる",
  study_schedule: { daily_minutes: 30, weekdays: ["mon", "wed", "fri"] },
  target_date: "2027-03-31",
}

/**
 * ユーザーの学習の目標の行（`user_goals` テーブル）を読む
 */
const selectGoalRows = async (userId: number) => testDb.select().from(userGoals).where(eq(userGoals.userId, userId))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("PUT /api/user/goal", () => {
  describe("正常系", () => {
    it("200 で保存後の値を返し、user_goals に 1 行できる", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(VALID_BODY)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: VALID_BODY })
      const rows = await selectGoalRows(user.id)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        dailyMinutes: 30,
        goalText: VALID_BODY.goal_text,
        studyWeekdays: ["mon", "wed", "fri"],
        targetDate: "2027-03-31",
        userId: user.id,
      })
    })

    it("曜日は月曜からの順に並べて保存する", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...VALID_BODY, study_schedule: { daily_minutes: 30, weekdays: ["sun", "fri", "mon", "wed"] } })

      expect(res.status).toBe(200)
      expect(res.body.goal.study_schedule).toEqual({ daily_minutes: 30, weekdays: ["mon", "wed", "fri", "sun"] })
      expect((await selectGoalRows(user.id))[0]).toMatchObject({ studyWeekdays: ["mon", "wed", "fri", "sun"] })
    })

    it("2 回目の PUT は同じ行を上書きし、行は 1 つのまま。study_schedule の null は予定を消す", async () => {
      const { token, user } = await createTestUser()
      await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(VALID_BODY)
      const [first] = await selectGoalRows(user.id)
      const body = { goal_text: "毎朝 1 問", study_schedule: null, target_date: null }

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: body })
      const rows = await selectGoalRows(user.id)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        id: first.id,
        dailyMinutes: null,
        goalText: "毎朝 1 問",
        studyWeekdays: null,
        targetDate: null,
      })
    })

    it("goal_text の前後の空白を除いて保存する", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...VALID_BODY, goal_text: "  辞書なしで読む\n" })

      expect(res.status).toBe(200)
      expect(res.body.goal.goal_text).toBe("辞書なしで読む")
      expect((await selectGoalRows(user.id))[0]).toMatchObject({ goalText: "辞書なしで読む" })
    })

    it.each(STUDY_DAILY_MINUTES)("1 日の分数 %i は 200", async (dailyMinutes) => {
      const { token } = await createTestUser()

      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...VALID_BODY, study_schedule: { daily_minutes: dailyMinutes, weekdays: ["tue"] } })

      expect(res.status).toBe(200)
      expect(res.body.goal.study_schedule).toEqual({ daily_minutes: dailyMinutes, weekdays: ["tue"] })
    })

    it.each([
      ["goal_text が 200 文字（上限ちょうど）", { goal_text: "あ".repeat(200) }],
      ["曜日が 7 つ（毎日）", { study_schedule: { daily_minutes: 30, weekdays: EVERY_DAY } }],
      ["target_date が過去の日付", { target_date: "2020-01-01" }],
      ["target_date がうるう日", { target_date: "2028-02-29" }],
    ])("%s は 200", async (_label, overrides) => {
      const { token } = await createTestUser()

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send({ ...VALID_BODY, ...overrides })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: { ...VALID_BODY, ...overrides } })
    })

    it("予定と一緒に送った週の目標（weekly_metric・weekly_target）は無視し、予定のまま保存する", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...VALID_BODY, weekly_metric: "minutes", weekly_target: 60 })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: VALID_BODY })
      expect((await selectGoalRows(user.id))[0]).toMatchObject({ dailyMinutes: 30, studyWeekdays: ["mon", "wed", "fri"] })
    })
  })

  describe("異常系", () => {
    it.each([
      ["goal_text が 201 文字（上限 + 1）", { goal_text: "あ".repeat(201) }],
      ["goal_text が空文字", { goal_text: "" }],
      ["goal_text が空白だけ", { goal_text: "   " }],
      ["daily_minutes が選択肢に無い値", { study_schedule: { daily_minutes: 20, weekdays: ["mon"] } }],
      ["daily_minutes が整数でない", { study_schedule: { daily_minutes: 10.5, weekdays: ["mon"] } }],
      ["daily_minutes が無い", { study_schedule: { weekdays: ["mon"] } }],
      ["weekdays が空", { study_schedule: { daily_minutes: 10, weekdays: [] } }],
      ["weekdays に同じ曜日が 2 つ", { study_schedule: { daily_minutes: 10, weekdays: ["mon", "mon"] } }],
      ["weekdays に STUDY_WEEKDAYS に無い値", { study_schedule: { daily_minutes: 10, weekdays: ["monday"] } }],
      ["weekdays が無い", { study_schedule: { daily_minutes: 10 } }],
      ["target_date が存在しない日付", { target_date: "2026-02-30" }],
      ["target_date がうるう年でない年の 2 月 29 日", { target_date: "2027-02-29" }],
      ["target_date が日付の形式でない", { target_date: "2027/03/31" }],
    ])("%s は 400 で、行を作らない", async (_label, overrides) => {
      const { token, user } = await createTestUser()

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send({ ...VALID_BODY, ...overrides })

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
      expect(await selectGoalRows(user.id)).toHaveLength(0)
    })

    it.each(["goal_text", "study_schedule", "target_date"])("項目 %s が欠けていると 400", async (key) => {
      const { token, user } = await createTestUser()
      const body: Record<string, unknown> = { ...VALID_BODY }
      delete body[key]

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
      expect(await selectGoalRows(user.id)).toHaveLength(0)
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).put("/api/user/goal").send(VALID_BODY)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返し、DB に行を作らない", async () => {
      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${generateAccessToken(999_999)}`)
        .send(VALID_BODY)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
      expect(await testDb.$count(userGoals)).toBe(0)
    })
  })
})

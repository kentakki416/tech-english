import request from "supertest"

import { eq, userGoals } from "@repo/db"
import { STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "@repo/domain"

import { UserPutGoalController } from "../../../src/controller/user/put-goal"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { userRouter } from "../../../src/routes/user-router"
import { insertUserGoal } from "../../fixture/learning-record"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/user",
  userRouter({ putGoal: new UserPutGoalController(new DrizzleUserGoalRepository(testDb), new DrizzleUserRepository(testDb)) }),
)
attachUnhandledExceptionHandler(app)

const EVERY_DAY = [...STUDY_WEEKDAYS]

const VALID_BODY = {
  goal_text: "英語の公式ドキュメントを辞書なしで読めるようになる",
  study_schedule: { daily_minutes: 30, weekdays: ["mon", "wed", "fri"] },
  target_date: "2027-03-31",
}

/**
 * VALID_BODY を保存したときのレスポンスの goal（週の目標は 3 日 × 30 分）
 */
const VALID_GOAL_RESPONSE = { ...VALID_BODY, weekly_metric: "minutes", weekly_target: 90 }

/**
 * 予定を知らない画面（mobile）が送る形
 */
const WEEKLY_GOAL_BODY = {
  goal_text: "英語の公式ドキュメントを辞書なしで読めるようになる",
  target_date: "2027-03-31",
  weekly_metric: "minutes",
  weekly_target: 60,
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
    it("200 で保存後の値と予定から出した週の目標を返し、user_goals に 1 行できる", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(VALID_BODY)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: VALID_GOAL_RESPONSE })
      const rows = await selectGoalRows(user.id)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        dailyMinutes: 30,
        goalText: VALID_BODY.goal_text,
        studyWeekdays: ["mon", "wed", "fri"],
        targetDate: "2027-03-31",
        userId: user.id,
        weeklyMetric: "minutes",
        weeklyTarget: 90,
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
      expect(res.body).toEqual({ goal: { ...body, weekly_metric: null, weekly_target: null } })
      const rows = await selectGoalRows(user.id)
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({
        id: first.id,
        dailyMinutes: null,
        goalText: "毎朝 1 問",
        studyWeekdays: null,
        targetDate: null,
        weeklyMetric: null,
        weeklyTarget: null,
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
      expect(res.body.goal).toMatchObject({ weekly_metric: "minutes", weekly_target: dailyMinutes })
    })

    it.each([
      ["goal_text が 200 文字（上限ちょうど）", { goal_text: "あ".repeat(200) }, VALID_GOAL_RESPONSE],
      [
        "曜日が 7 つ（毎日）",
        { study_schedule: { daily_minutes: 30, weekdays: EVERY_DAY } },
        { ...VALID_GOAL_RESPONSE, study_schedule: { daily_minutes: 30, weekdays: EVERY_DAY }, weekly_target: 210 },
      ],
      ["target_date が過去の日付", { target_date: "2020-01-01" }, VALID_GOAL_RESPONSE],
      ["target_date がうるう日", { target_date: "2028-02-29" }, VALID_GOAL_RESPONSE],
    ])("%s は 200", async (_label, overrides, expected) => {
      const { token } = await createTestUser()

      const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send({ ...VALID_BODY, ...overrides })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ goal: { ...expected, ...overrides } })
    })

    describe("予定を知らない画面（mobile）が週の目標で送る", () => {
      it("週の目標を予定に直して保存し（60 分は毎日 10 分）、今の項目も返す", async () => {
        const { token, user } = await createTestUser()

        const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send(WEEKLY_GOAL_BODY)

        expect(res.status).toBe(200)
        expect(res.body).toEqual({
          goal: {
            goal_text: WEEKLY_GOAL_BODY.goal_text,
            study_schedule: { daily_minutes: 10, weekdays: EVERY_DAY },
            target_date: "2027-03-31",
            weekly_metric: "minutes",
            weekly_target: 70,
          },
        })
        expect((await selectGoalRows(user.id))[0]).toMatchObject({ dailyMinutes: 10, studyWeekdays: EVERY_DAY })
      })

      it("週の目標が今の予定から出るもの（3 日 × 30 分 = 90 分）と同じなら、予定の曜日を変えない", async () => {
        const { token, user } = await createTestUser()
        await insertUserGoal(user.id, { dailyMinutes: 30, studyWeekdays: ["mon", "wed", "fri"] })

        const res = await request(app)
          .put("/api/user/goal")
          .set("Authorization", `Bearer ${token}`)
          .send({ ...WEEKLY_GOAL_BODY, goal_text: "目標の文だけ直す", weekly_target: 90 })

        expect(res.status).toBe(200)
        expect(res.body.goal).toMatchObject({ goal_text: "目標の文だけ直す", study_schedule: { daily_minutes: 30, weekdays: ["mon", "wed", "fri"] } })
        expect((await selectGoalRows(user.id))[0]).toMatchObject({ dailyMinutes: 30, studyWeekdays: ["mon", "wed", "fri"] })
      })

      it.each([
        ["問題数は既定の予定（毎日 10 分）", { weekly_metric: "passages", weekly_target: 5 }, { daily_minutes: 10, weekdays: EVERY_DAY }],
        ["weekly_target が 1（下限ちょうど）は毎日 5 分", { weekly_target: 1 }, { daily_minutes: 5, weekdays: EVERY_DAY }],
        ["weekly_target が 10080（1 週間の分数。上限ちょうど）は毎日 30 分", { weekly_target: 10_080 }, { daily_minutes: 30, weekdays: EVERY_DAY }],
        ["週の目標が両方 null は予定を消す", { weekly_metric: null, weekly_target: null }, null],
      ])("%s", async (_label, overrides, studySchedule) => {
        const { token, user } = await createTestUser()
        await insertUserGoal(user.id)

        const res = await request(app).put("/api/user/goal").set("Authorization", `Bearer ${token}`).send({ ...WEEKLY_GOAL_BODY, ...overrides })

        expect(res.status).toBe(200)
        expect(res.body.goal.study_schedule).toEqual(studySchedule)
        expect(await selectGoalRows(user.id)).toHaveLength(1)
      })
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
      ["study_schedule と週の目標を一緒に送る", { weekly_metric: "minutes", weekly_target: 90 }],
      ["study_schedule と週の目標の null を一緒に送る", { weekly_metric: null, weekly_target: null }],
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

    it.each([
      ["weekly_target が 0（下限 − 1）", { weekly_target: 0 }],
      ["weekly_target が 10081（上限 + 1）", { weekly_target: 10_081 }],
      ["weekly_target が整数でない", { weekly_target: 1.5 }],
      ["週の目標の指標だけ", { weekly_metric: "passages", weekly_target: null }],
      ["週の目標の値だけ", { weekly_metric: null, weekly_target: 5 }],
      ["weekly_metric が GOAL_METRICS に無い値", { weekly_metric: "hours" }],
    ])("週の目標で送るとき、%s は 400 で、行を作らない", async (_label, overrides) => {
      const { token, user } = await createTestUser()

      const res = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ ...WEEKLY_GOAL_BODY, ...overrides })

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
      expect(await selectGoalRows(user.id)).toHaveLength(0)
    })

    it.each([
      ["goal_text", VALID_BODY],
      ["target_date", VALID_BODY],
      ["study_schedule", VALID_BODY],
      ["weekly_metric", WEEKLY_GOAL_BODY],
      ["weekly_target", WEEKLY_GOAL_BODY],
    ])("項目 %s が欠けていると 400（予定も週の目標も無い・週の目標の片方だけを含む）", async (key, base) => {
      const { token, user } = await createTestUser()
      const body: Record<string, unknown> = { ...base }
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

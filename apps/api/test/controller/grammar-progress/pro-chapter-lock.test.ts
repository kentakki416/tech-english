import request from "supertest"

import { eq, grammarActivities, userSubscriptions } from "@repo/db"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { answerSectionCorrectly, completeSectionWithCorrectAnswers, CORRECT_ANSWERS, createGrammarProgressTestApp } from "./app"

/**
 * 章 alpha の確認問題と章末テストを Pro だけにする
 */
const app = createGrammarProgressTestApp({ alphaRequiredPlan: "pro" })

/**
 * 章 alpha（第 1 章）を Pro だけにし、下書きの章 beta（第 2 章・Free）と gamma（第 3 章・Pro）も出す。Free は alpha を飛ばして beta へ進む
 */
const skipApp = createGrammarProgressTestApp({ alphaRequiredPlan: "pro", includeDrafts: true })

const LOCKED_DETAIL = { code: "grammar_chapter_locked", meta: { chapter_key: "alpha" } }

/**
 * ユーザーに期限なしの Pro の行を入れる
 */
const insertProSubscription = async (userId: number) =>
  testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-11-01T00:00:00.000Z"), userId })

/**
 * 節 alpha.one の 1 問目に正しく答える
 */
const answerFirstExercise = async (token: string, clientActivityId: string = crypto.randomUUID()) =>
  request(app)
    .post("/api/grammar-progress/sections/alpha.one/answers")
    .set("Authorization", `Bearer ${token}`)
    .send({ ...CORRECT_ANSWERS[0], active_seconds: 30, client_activity_id: clientActivityId })

/**
 * skipApp で章 alpha の章末テストに、3 問とも 0 番（正解）を選んだ答えを提出する
 */
const submitAlphaTest = async (token: string) =>
  request(skipApp)
    .post("/api/grammar-progress/tests/alpha")
    .set("Authorization", `Bearer ${token}`)
    .send({
      active_seconds: 300,
      answers: ["q-1", "q-2", "q-3"].map((exerciseKey) => ({ answer: { choice_index: 0, type: "choice" }, exercise_key: exerciseKey })),
      client_activity_id: crypto.randomUUID(),
    })

/**
 * skipApp で学習パスを取得し、現在地のマスのキーと、ユニットのキーごとのマスの状態（定義の順）を返す
 */
const fetchPathTileStates = async (token: string) => {
  const res = await request(skipApp).get("/api/path").set("Authorization", `Bearer ${token}`)
  expect(res.status).toBe(200)
  return {
    currentTileKey: res.body.current_tile_key,
    tileStatesByUnit: Object.fromEntries(
      res.body.units.map((unit: { key: string; tiles: { state: string }[] }) => [unit.key, unit.tiles.map((tile) => tile.state)]),
    ),
  }
}

/**
 * ユーザーの文法の活動の行の数を数える
 */
const countActivityRows = async (userId: number) => testDb.$count(grammarActivities, eq(grammarActivities.userId, userId))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("Pro の章の鍵", () => {
  describe("正常系", () => {
    it("Free の文法の進みは、Pro の章を鍵の章として返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/grammar-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.locked_chapter_keys).toEqual(["alpha"])
    })

    it("Free の学習パスは、Pro の章のマスを鍵にして現在地を置かない", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.current_tile_key).toBeNull()
      expect(res.body.units[0].tiles.map((tile: { state: string }) => tile.state)).toEqual(["locked", "locked", "locked"])
    })

    it("Pro は鍵の章が無く、Pro の章の設問に答えられ、学習パスの現在地も Pro の章に置く", async () => {
      const { token, user } = await createTestUser()
      await insertProSubscription(user.id)

      const [progressRes, answerRes, pathRes] = [
        await request(app).get("/api/grammar-progress").set("Authorization", `Bearer ${token}`),
        await answerFirstExercise(token),
        await request(app).get("/api/path").set("Authorization", `Bearer ${token}`),
      ]

      expect(progressRes.body.locked_chapter_keys).toEqual([])
      expect(answerRes.status).toBe(200)
      expect(pathRes.body.current_tile_key).toBe("alpha.one")
      expect(
        await testDb
          .select({ exerciseKey: grammarActivities.exerciseKey, isCorrect: grammarActivities.isCorrect, kind: grammarActivities.kind, sectionKey: grammarActivities.sectionKey })
          .from(grammarActivities)
          .where(eq(grammarActivities.userId, user.id)),
      ).toEqual([{ exerciseKey: CORRECT_ANSWERS[0].exercise_key, isCorrect: true, kind: "answer", sectionKey: "alpha.one" }])
    })

    it("Pro の間に記録した答えの再送は、Pro が外れた後でも 403 にせず記録した正誤を返し、記録しなおさない", async () => {
      const { token, user } = await createTestUser()
      await insertProSubscription(user.id)
      const clientActivityId = crypto.randomUUID()
      await answerFirstExercise(token, clientActivityId)
      await testDb.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))

      const res = await answerFirstExercise(token, clientActivityId)

      expect(res.status).toBe(200)
      expect(res.body.result.is_correct).toBe(true)
      expect(await countActivityRows(user.id)).toBe(1)
    })

    it("Free で鍵の章を飛ばして次の章を進めた後に Pro になり、飛ばした章を終えると、飛ばしたマスが埋まる（現在地は引き戻さない）", async () => {
      const { token, user } = await createTestUser()
      expect((await completeSectionWithCorrectAnswers(skipApp, token, "beta.one")).status).toBe(200)
      expect(await fetchPathTileStates(token)).toEqual({
        currentTileKey: "beta.test",
        tileStatesByUnit: { alpha: ["locked", "locked", "locked"], beta: ["completed", "current"], gamma: ["locked", "locked"] },
      })
      await insertProSubscription(user.id)
      expect(await fetchPathTileStates(token)).toEqual({
        currentTileKey: "beta.test",
        tileStatesByUnit: { alpha: ["stranded", "stranded", "stranded"], beta: ["completed", "current"], gamma: ["upcoming", "upcoming"] },
      })

      expect((await completeSectionWithCorrectAnswers(skipApp, token, "alpha.one")).status).toBe(200)
      expect((await completeSectionWithCorrectAnswers(skipApp, token, "alpha.two")).status).toBe(200)
      expect((await submitAlphaTest(token)).status).toBe(200)

      expect(await fetchPathTileStates(token)).toEqual({
        currentTileKey: "beta.test",
        tileStatesByUnit: { alpha: ["completed", "completed", "completed"], beta: ["completed", "current"], gamma: ["upcoming", "upcoming"] },
      })
    })

    it("飛ばした章の章末テストを節より先に出すと、取り残しのマスを埋めてもユニットは終えず、最後の節でユニットを終える", async () => {
      const { token, user } = await createTestUser()
      await completeSectionWithCorrectAnswers(skipApp, token, "beta.one")
      await insertProSubscription(user.id)

      const testSubmission = await submitAlphaTest(token)
      const alphaOne = await completeSectionWithCorrectAnswers(skipApp, token, "alpha.one")
      const alphaTwo = await completeSectionWithCorrectAnswers(skipApp, token, "alpha.two")

      expect(testSubmission.body.rewards.path.completed_tiles).toEqual([
        { is_unit_completed: false, key: "alpha.test", title: "章末テスト：alpha", unit_title: "alpha の章", was_stranded: true },
      ])
      expect(alphaOne.body.rewards.path.completed_tiles).toEqual([
        { is_unit_completed: false, key: "alpha.one", title: "alpha.one の名前", unit_title: "alpha の章", was_stranded: true },
      ])
      expect(alphaTwo.body.rewards.path.completed_tiles).toEqual([
        { is_unit_completed: true, key: "alpha.two", title: "alpha.two の名前", unit_title: "alpha の章", was_stranded: true },
      ])
      expect(await fetchPathTileStates(token)).toEqual({
        currentTileKey: "beta.test",
        tileStatesByUnit: { alpha: ["completed", "completed", "completed"], beta: ["completed", "current"], gamma: ["upcoming", "upcoming"] },
      })
    })
  })

  describe("異常系", () => {
    it("Free で Pro の章の設問に答えると 403（grammar_chapter_locked）で、答えを記録しない", async () => {
      const { token, user } = await createTestUser()

      const res = await answerFirstExercise(token)

      expect(res.status).toBe(403)
      expect(res.body.details).toEqual([expect.objectContaining(LOCKED_DETAIL)])
      expect(await countActivityRows(user.id)).toBe(0)
    })

    it("Free で Pro の章の節を完了しようとすると 403 で、完了を記録しない", async () => {
      const { token, user } = await createTestUser()
      await insertProSubscription(user.id)
      await answerSectionCorrectly(app, token, "alpha.one")
      /**
       * 答えた後に Pro が外れた
       */
      await testDb.delete(userSubscriptions).where(eq(userSubscriptions.userId, user.id))

      const res = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/complete")
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 20, client_activity_id: crypto.randomUUID() })

      expect(res.status).toBe(403)
      expect(res.body.details).toEqual([expect.objectContaining(LOCKED_DETAIL)])
      expect(await countActivityRows(user.id)).toBe(CORRECT_ANSWERS.length)
    })

    it("Free で Pro の章の章末テストを出すと 403 で、採点を記録しない", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app)
        .post("/api/grammar-progress/tests/alpha")
        .set("Authorization", `Bearer ${token}`)
        .send({
          active_seconds: 300,
          answers: ["q-1", "q-2", "q-3"].map((exerciseKey) => ({ answer: { choice_index: 0, type: "choice" }, exercise_key: exerciseKey })),
          client_activity_id: crypto.randomUUID(),
        })

      expect(res.status).toBe(403)
      expect(res.body.details).toEqual([expect.objectContaining(LOCKED_DETAIL)])
      expect(await countActivityRows(user.id)).toBe(0)
    })
  })
})

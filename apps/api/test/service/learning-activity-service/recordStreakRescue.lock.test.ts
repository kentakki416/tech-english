import { asc, eq, streakRescues } from "@repo/db"

import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { recordStreakRescue } from "../../../src/service/learning-activity-service"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../../controller/setup"
import { insertGrammarAnswer } from "../../fixture/grammar-progress"
import { insertAttemptUser } from "../../fixture/passage"

/**
 * users の行のロックの効き目は mock では確かめられないので、このファイルだけ実 DB で流す
 */
const repo = {
  learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
  streakRescueRepository: new DrizzleStreakRescueRepository(testDb),
  userRepository: new DrizzleUserRepository(testDb),
}
const transactionRunner = new DrizzleTransactionRunner(testDb)

const TODAY = "2026-10-14"

/**
 * 後のトランザクションがロックで待つ間に、先のトランザクションをコミットさせるまでの時間
 */
const WAIT_BEFORE_COMMIT_MS = 200

/**
 * テストの中で処理を待ち合わせる門を作る。opened は open を呼ぶまで解決しない
 */
const createGate = () => {
  let resolveOpened: () => void = () => undefined
  const opened = new Promise<void>((resolve) => {
    resolveOpened = resolve
  })
  return { open: () => resolveOpened(), opened }
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("recordStreakRescue（同時に届いた 2 つの活動）", () => {
  describe("正常系", () => {
    it("先の活動が昨日に救済を使ってコミットするまで後の活動は待ち、後の活動は救済を使わない（使ったとも言わない）", async () => {
      const user = await insertAttemptUser()
      await insertGrammarAnswer(user.id, { studyDate: "2026-10-12" })
      await insertGrammarAnswer(user.id, { studyDate: TODAY })
      await testDb.insert(streakRescues).values([
        { earnedOn: "2026-10-01", userId: user.id },
        { earnedOn: "2026-10-05", userId: user.id },
      ])
      const firstRecorded = createGate()
      const firstCanCommit = createGate()

      const first = transactionRunner.run(async (tx) => {
        const recorded = await recordStreakRescue(repo, { today: TODAY, tx, userId: user.id })
        firstRecorded.open()
        await firstCanCommit.opened
        return recorded
      })
      await firstRecorded.opened
      const second = transactionRunner.run(async (tx) => recordStreakRescue(repo, { today: TODAY, tx, userId: user.id }))
      await new Promise((resolve) => setTimeout(resolve, WAIT_BEFORE_COMMIT_MS))
      firstCanCommit.open()

      expect(await Promise.all([first, second])).toEqual([
        {
          earned: false,
          events: [{ name: "streak_rescue_used", properties: { rescued_date: "2026-10-13" }, source: "api", userId: user.id }],
          usedDates: ["2026-10-13"],
        },
        { earned: false, events: [], usedDates: [] },
      ])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id)).orderBy(asc(streakRescues.earnedOn)))
        .toMatchObject([{ earnedOn: "2026-10-01", usedOn: "2026-10-13" }, { earnedOn: "2026-10-05", usedOn: null }])
    })
  })
})

import { eq, streakRescues } from "@repo/db"

import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { recordWeeklyMission } from "../../../src/service/learning-activity-service"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../../controller/setup"
import { createGate, WAIT_BEFORE_COMMIT_MS } from "../../fixture/gate"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertAttemptUser, insertGeneratedPassage, insertSubmittedAttempt } from "../../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { insertWeeklyMission, selectWeeklyMissions } from "../../fixture/weekly-mission"

/**
 * users の行のロックの効き目は mock では確かめられないので、このファイルだけ実 DB で流す
 */
const repo = {
  grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
  grammarProgressRepository: new DrizzleGrammarProgressRepository(testDb),
  learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
  streakRescueRepository: new DrizzleStreakRescueRepository(testDb),
  userGoalRepository: new DrizzleUserGoalRepository(testDb),
  userRepository: new DrizzleUserRepository(testDb),
  userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
  weeklyMissionRepository: new DrizzleWeeklyMissionRepository(testDb),
}
const transactionRunner = new DrizzleTransactionRunner(testDb)

/**
 * 2026-10-14 は水曜で、その週は 2026-10-12（月）から
 */
const TODAY = "2026-10-14"

const WEEK_START = "2026-10-12"

const NOW = new Date("2026-10-14T03:00:00.000Z")

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("recordWeeklyMission（同時に届いた 2 つの活動）", () => {
  describe("正常系", () => {
    it("どちらも課題に届いていても、先の活動が達成をコミットするまで後の活動は待ち、達成は 1 回・救済は 1 つだけ増える", async () => {
      const user = await insertAttemptUser()
      const generated = await insertGeneratedPassage({ status: "published" })
      await insertSubmittedAttempt(generated.passage.id, user.id, 3)
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      const firstReview = await insertVocabularyReview(user.id, card.id, { studyDate: TODAY })
      const secondReview = await insertVocabularyReview(user.id, card.id, { studyDate: TODAY })
      await insertWeeklyMission(user.id, WEEK_START)
      const firstRecorded = createGate()
      const firstCanCommit = createGate()

      const first = transactionRunner.run(async (tx) => {
        const recorded = await recordWeeklyMission(
          {
            activity: { clientReviewId: firstReview.clientReviewId, kind: "vocabulary_review" },
            now: NOW,
            today: TODAY,
            tx,
            userId: user.id,
          },
          repo,
          { promoProUntil: null },
        )
        firstRecorded.open()
        await firstCanCommit.opened
        return recorded
      })
      await firstRecorded.opened
      const second = transactionRunner.run(async (tx) => recordWeeklyMission(
        {
          activity: { clientReviewId: secondReview.clientReviewId, kind: "vocabulary_review" },
          now: NOW,
          today: TODAY,
          tx,
          userId: user.id,
        },
        repo,
        { promoProUntil: null },
      ))
      await new Promise((resolve) => setTimeout(resolve, WAIT_BEFORE_COMMIT_MS))
      firstCanCommit.open()

      expect(await Promise.all([first, second])).toEqual([
        {
          events: [{
            name: "weekly_mission_completed",
            properties: { rescue_earned: 1, week_start: WEEK_START },
            source: "api",
            userId: user.id,
          }],
        },
        { events: [] },
      ])
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedActivityKey: `vocabulary_review:${firstReview.clientReviewId}`,
        completedAt: NOW,
        rescueEarned: true,
        weekStart: WEEK_START,
      }])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id)))
        .toMatchObject([{ earnedOn: TODAY, reason: "weekly_mission", usedOn: null }])
    })
  })
})

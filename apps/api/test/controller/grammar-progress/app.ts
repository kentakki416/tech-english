import request from "supertest"

import type { Plan } from "@repo/domain"
import { createEventTracker, type EventTracker } from "@repo/events"

import { GrammarAnswerController } from "../../../src/controller/grammar-progress/answer"
import { GrammarCompleteController } from "../../../src/controller/grammar-progress/complete"
import { GrammarProgressListController } from "../../../src/controller/grammar-progress/list"
import { GrammarSectionProgressController } from "../../../src/controller/grammar-progress/section"
import { GrammarTestGetController } from "../../../src/controller/grammar-progress/test-get"
import { GrammarTestSubmitController } from "../../../src/controller/grammar-progress/test-submit"
import { PathCelebrateController } from "../../../src/controller/path/celebrate"
import { PathGetController } from "../../../src/controller/path/get"
import { UserStatsController } from "../../../src/controller/user/stats"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { grammarProgressRouter } from "../../../src/routes/grammar-progress-router"
import { pathRouter } from "../../../src/routes/path-router"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"
import { testDb } from "../setup"

/**
 * 文法の進みのテスト用の app を作る。本物の authMiddleware の後に、fixture のカタログで文法の進みの router と、XP を確かめる統計の router と、マスを確かめるパスの router を置く。
 * testExerciseCount は章 alpha の章末テストの問題の数（4 択。正解はどれも 0）、alphaRequiredPlan は章 alpha の問題を解けるプラン（既定は free）、
 * includeDrafts は下書きの章 beta・gamma も出すか（既定は出さない）。全員 Pro の期間は無い
 */
export const createGrammarProgressTestApp = ({
  alphaRequiredPlan,
  eventTracker = createEventTracker({ type: "none" }),
  includeDrafts = false,
  testExerciseCount,
}: { alphaRequiredPlan?: Plan; eventTracker?: EventTracker; includeDrafts?: boolean; testExerciseCount?: number } = {}) => {
  const grammarContentRepository = new PackageGrammarContentRepository({
    catalog: buildGrammarCatalogFixture({ alphaRequiredPlan, testExerciseCount }),
    includeDrafts,
  })
  const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
  const learningPathRepository = new DrizzleLearningPathRepository(testDb)
  const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
  const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
  const transactionRunner = new DrizzleTransactionRunner(testDb)
  const userGoalRepository = new DrizzleUserGoalRepository(testDb)
  const userRepository = new DrizzleUserRepository(testDb)
  const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)
  const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(testDb)

  const app = createTestApp()
  app.use(
    "/api/grammar-progress",
    grammarProgressRouter({
      answer: new GrammarAnswerController(
        {
          grammarContentRepository,
          grammarProgressRepository,
          learningRecordRepository,
          streakRescueRepository,
          transactionRunner,
          userRepository,
          userSubscriptionRepository,
        },
        { eventTracker, promoProUntil: null },
      ),
      complete: new GrammarCompleteController(
        {
          grammarContentRepository,
          grammarProgressRepository,
          learningPathRepository,
          learningRecordRepository,
          streakRescueRepository,
          transactionRunner,
          userGoalRepository,
          userRepository,
          userSubscriptionRepository,
          weeklyMissionRepository,
        },
        { eventTracker, promoProUntil: null },
      ),
      list: new GrammarProgressListController(
        { grammarContentRepository, grammarProgressRepository, userSubscriptionRepository },
        { promoProUntil: null },
      ),
      section: new GrammarSectionProgressController({ grammarContentRepository, grammarProgressRepository }),
      testGet: new GrammarTestGetController({ grammarContentRepository, grammarProgressRepository }),
      testSubmit: new GrammarTestSubmitController(
        {
          grammarContentRepository,
          grammarProgressRepository,
          learningPathRepository,
          learningRecordRepository,
          streakRescueRepository,
          transactionRunner,
          userGoalRepository,
          userRepository,
          userSubscriptionRepository,
          weeklyMissionRepository,
        },
        { eventTracker, promoProUntil: null },
      ),
    }),
  )
  app.use(
    "/api/user",
    userRouter({
      stats: new UserStatsController(
        {
          grammarContentRepository,
          grammarProgressRepository,
          learningRecordRepository,
          streakRescueRepository,
          userGoalRepository,
          userRepository,
          userSubscriptionRepository,
          weeklyMissionRepository,
        },
        { promoProUntil: null },
      ),
    }),
  )
  app.use(
    "/api/path",
    pathRouter({
      celebrate: new PathCelebrateController({ learningPathRepository }, { eventTracker }),
      get: new PathGetController({ grammarContentRepository, learningPathRepository, userSubscriptionRepository }, { promoProUntil: null }),
    }),
  )
  attachUnhandledExceptionHandler(app)
  return app
}

/**
 * 節 alpha.one の 3 問に、1 回目で全部正解する答え
 */
export const CORRECT_ANSWERS = [
  { answer: { choice_index: 0, type: "choice" }, exercise_key: "alpha-choice" },
  { answer: { tokens: ["This", "setting", "is", "ignored."], type: "reorder" }, exercise_key: "alpha-reorder" },
  { answer: { text: "is called", type: "fill_blank" }, exercise_key: "alpha-fill" },
] as const

/**
 * 節ごとの、設問に 1 回目で全部正解する答え。beta.one は下書きの章 beta の節（includeDrafts の app で使う）
 */
const CORRECT_ANSWERS_BY_SECTION = {
  "alpha.one": CORRECT_ANSWERS,
  "alpha.two": [
    { answer: { choice_index: 0, type: "choice" }, exercise_key: "alpha-two-1" },
    { answer: { choice_index: 0, type: "choice" }, exercise_key: "alpha-two-2" },
  ],
  "beta.one": [{ answer: { choice_index: 0, type: "choice" }, exercise_key: "beta.one-q" }],
} as const

/**
 * 節の設問に 1 回目で全部正解する（完了はしない）
 */
export const answerSectionCorrectly = async (
  app: ReturnType<typeof createGrammarProgressTestApp>,
  token: string,
  sectionKey: keyof typeof CORRECT_ANSWERS_BY_SECTION,
): Promise<void> => {
  for (const answer of CORRECT_ANSWERS_BY_SECTION[sectionKey]) {
    const res = await request(app)
      .post(`/api/grammar-progress/sections/${sectionKey}/answers`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ...answer, active_seconds: 30, client_activity_id: crypto.randomUUID() })
    expect(res.status).toBe(200)
  }
}

/**
 * 節の設問に 1 回目で全部正解してから完了し、完了の返事を返す
 */
export const completeSectionWithCorrectAnswers = async (
  app: ReturnType<typeof createGrammarProgressTestApp>,
  token: string,
  sectionKey: keyof typeof CORRECT_ANSWERS_BY_SECTION,
): Promise<request.Response> => {
  await answerSectionCorrectly(app, token, sectionKey)
  return request(app)
    .post(`/api/grammar-progress/sections/${sectionKey}/complete`)
    .set("Authorization", `Bearer ${token}`)
    .send({ active_seconds: 20, client_activity_id: crypto.randomUUID() })
}

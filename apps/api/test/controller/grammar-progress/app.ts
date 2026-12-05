import { GrammarAnswerController } from "../../../src/controller/grammar-progress/answer"
import { GrammarCompleteController } from "../../../src/controller/grammar-progress/complete"
import { GrammarProgressListController } from "../../../src/controller/grammar-progress/list"
import { GrammarSectionProgressController } from "../../../src/controller/grammar-progress/section"
import { GrammarTestGetController } from "../../../src/controller/grammar-progress/test-get"
import { GrammarTestSubmitController } from "../../../src/controller/grammar-progress/test-submit"
import { UserStatsController } from "../../../src/controller/user/stats"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { grammarProgressRouter } from "../../../src/routes/grammar-progress-router"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"
import { testDb } from "../setup"

/**
 * 本物の authMiddleware の後に、fixture のカタログ（下書きは出さない）で文法の進みの router と、XP を確かめる統計の router を置く。
 * testExerciseCount は章 alpha の章末テストの問題の数（4 択。正解はどれも 0）
 */
export const createGrammarProgressTestApp = ({ testExerciseCount }: { testExerciseCount?: number } = {}) => {
  const grammarContentRepository = new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture({ testExerciseCount }), includeDrafts: false })
  const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
  const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
  const transactionRunner = new DrizzleTransactionRunner(testDb)
  const userRepository = new DrizzleUserRepository(testDb)

  const app = createTestApp()
  app.use(
    "/api/grammar-progress",
    grammarProgressRouter({
      answer: new GrammarAnswerController(grammarContentRepository, grammarProgressRepository, transactionRunner, userRepository),
      complete: new GrammarCompleteController(grammarContentRepository, grammarProgressRepository, learningRecordRepository, transactionRunner, userRepository),
      list: new GrammarProgressListController(grammarContentRepository, grammarProgressRepository),
      section: new GrammarSectionProgressController(grammarContentRepository, grammarProgressRepository),
      testGet: new GrammarTestGetController(grammarContentRepository, grammarProgressRepository),
      testSubmit: new GrammarTestSubmitController(grammarContentRepository, grammarProgressRepository, learningRecordRepository, transactionRunner, userRepository),
    }),
  )
  app.use(
    "/api/user",
    userRouter({
      stats: new UserStatsController(grammarContentRepository, learningRecordRepository, new DrizzleUserGoalRepository(testDb), userRepository),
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

import { createEventTracker, type EventTracker } from "@repo/events"

import { AttemptSubmitController } from "../../../src/controller/attempt/submit"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { testDb } from "../setup"

/**
 * 挑戦の提出の controller を、テスト用の DB につないだ repository と fixture の文法の目録で作る。全員 Pro の期間は無い
 */
export const createAttemptSubmitController = (eventTracker: EventTracker = createEventTracker({ type: "none" })) =>
  new AttemptSubmitController(
    {
      grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
      grammarProgressRepository: new DrizzleGrammarProgressRepository(testDb),
      learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
      passageRepository: new DrizzlePassageRepository(testDb),
      readingAttemptRepository: new DrizzleReadingAttemptRepository(testDb),
      streakRescueRepository: new DrizzleStreakRescueRepository(testDb),
      transactionRunner: new DrizzleTransactionRunner(testDb),
      userGoalRepository: new DrizzleUserGoalRepository(testDb),
      userRepository: new DrizzleUserRepository(testDb),
      userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
      weeklyMissionRepository: new DrizzleWeeklyMissionRepository(testDb),
    },
    { eventTracker, promoProUntil: null },
  )

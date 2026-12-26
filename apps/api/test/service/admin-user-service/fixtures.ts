import type { AuthAccountRepository, UserPlanChangeRepository } from "../../../src/repository"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { createMockWeeklyMissionRepository } from "../../fixture/weekly-mission-repository-mock"
import { createMockGrammarProgressRepository } from "../grammar-progress-service/fixtures"
import {
  createMockLearningRecordRepository,
  createMockUserGoalRepository,
  createMockUserRepository,
} from "../learning-record-service/fixtures"
import { createMockUserSubscriptionRepository, createMockVocabularyRepository } from "../vocabulary-service/fixtures"

/**
 * 学習のまとめ・単語帳の数はマイページの Service のモックを使い回す
 */

export { FIXED_NOW, USER } from "../learning-record-service/fixtures"

/**
 * AuthAccountRepository のモックを作る。findProvidersByUserId は既定で空の配列を返す
 */
export const createMockAuthAccountRepository = () => ({
  create: vi.fn<AuthAccountRepository["create"]>(),
  findByProvider: vi.fn<AuthAccountRepository["findByProvider"]>(),
  findProvidersByUserId: vi.fn<AuthAccountRepository["findProvidersByUserId"]>().mockResolvedValue([]),
})

/**
 * UserPlanChangeRepository のモックを作る。findRecentByUserId は既定で空の配列を返す
 */
export const createMockUserPlanChangeRepository = () => ({
  create: vi.fn<UserPlanChangeRepository["create"]>(),
  findRecentByUserId: vi.fn<UserPlanChangeRepository["findRecentByUserId"]>().mockResolvedValue([]),
})

/**
 * admin のユーザー管理の service に渡す Repository のモックを、まとめて作る
 */
export const createMockAdminUserRepo = () => ({
  authAccountRepository: createMockAuthAccountRepository(),
  grammarContentRepository: createMockGrammarContentRepository(),
  grammarProgressRepository: createMockGrammarProgressRepository(),
  learningRecordRepository: createMockLearningRecordRepository(),
  streakRescueRepository: createMockStreakRescueRepository(),
  userGoalRepository: createMockUserGoalRepository(),
  userPlanChangeRepository: createMockUserPlanChangeRepository(),
  userRepository: createMockUserRepository(),
  userSubscriptionRepository: createMockUserSubscriptionRepository(),
  vocabularyRepository: createMockVocabularyRepository(),
  weeklyMissionRepository: createMockWeeklyMissionRepository(),
})

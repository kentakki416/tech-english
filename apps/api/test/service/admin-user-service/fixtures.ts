import type { AuthAccountRepository } from "../../../src/repository"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import {
  createMockLearningRecordRepository,
  createMockUserGoalRepository,
  createMockUserRepository,
} from "../learning-record-service/fixtures"
import { createMockVocabularyRepository } from "../vocabulary-service/fixtures"

/**
 * 学習のまとめ・単語帳の数はマイページの Service のモックを使い回す
 */

export { FIXED_NOW, USER } from "../learning-record-service/fixtures"

export const createMockAuthAccountRepository = () => ({
  create: vi.fn<AuthAccountRepository["create"]>(),
  findByProvider: vi.fn<AuthAccountRepository["findByProvider"]>(),
  findProvidersByUserId: vi.fn<AuthAccountRepository["findProvidersByUserId"]>().mockResolvedValue([]),
})

export const createMockAdminUserRepo = () => ({
  authAccountRepository: createMockAuthAccountRepository(),
  grammarContentRepository: createMockGrammarContentRepository(),
  learningRecordRepository: createMockLearningRecordRepository(),
  streakRescueRepository: createMockStreakRescueRepository(),
  userGoalRepository: createMockUserGoalRepository(),
  userRepository: createMockUserRepository(),
  vocabularyRepository: createMockVocabularyRepository(),
})

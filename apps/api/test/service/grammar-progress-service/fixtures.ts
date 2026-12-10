import type { GrammarActivity, GrammarSectionProgress } from "@repo/domain"

import type {
  GrammarAnswerActivity,
  GrammarProgressRepository,
  TransactionContext,
  TransactionRunner,
} from "../../../src/repository"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { createMockStreakRescueRepository } from "../../fixture/streak-rescue-repository-mock"
import { createMockLearningRecordRepository, createMockUserRepository, USER } from "../learning-record-service/fixtures"

export { USER }

/**
 * 2026-10-10T15:30Z は Asia/Tokyo で 2026-10-11
 */
export const FIXED_NOW = new Date("2026-10-10T15:30:00.000Z")

export const TODAY = "2026-10-11"

/**
 * fixture の節 alpha.one（設問は alpha-choice〈4 択・正解 0〉・alpha-reorder・alpha-fill）
 */
export const ALPHA_ONE = buildGrammarCatalogFixture().parts[0].chapters[0].sections[0]

export const CLIENT_ACTIVITY_ID = "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d"

/**
 * 目印のトークンを tx として callback を実行する（読み書きが同じ tx に乗っているかを確かめるため）
 */
export const TX = { fake: "tx" } as unknown as TransactionContext

export const buildGrammarActivity = (overrides: Partial<GrammarActivity> = {}): GrammarActivity => ({
  id: 100,
  activeSeconds: 30,
  answer: { choiceIndex: 0, type: "choice" },
  clientActivityId: CLIENT_ACTIVITY_ID,
  correctCount: null,
  exerciseCount: null,
  exerciseKey: "alpha-choice",
  isCorrect: true,
  kind: "answer",
  sectionKey: "alpha.one",
  studyDate: TODAY,
  userId: USER.id,
  createdAt: FIXED_NOW,
  updatedAt: FIXED_NOW,
  ...overrides,
})

export const buildAnswer = (exerciseKey: string, isCorrect: boolean, id = 1): GrammarAnswerActivity => ({
  id,
  answer: { choiceIndex: 0, type: "choice" },
  exerciseKey,
  isCorrect,
  createdAt: FIXED_NOW,
})

export const buildProgress = (overrides: Partial<GrammarSectionProgress> = {}): GrammarSectionProgress => ({
  id: 300,
  completedActivityId: null,
  completedAt: null,
  completedStudyDate: null,
  correctCount: null,
  exerciseCount: 3,
  sectionKey: "alpha.one",
  userId: USER.id,
  createdAt: FIXED_NOW,
  updatedAt: FIXED_NOW,
  ...overrides,
})

/**
 * 既定は記録が何も無く、insertActivity は渡した行に id 200 を振って返す
 */
export const createMockGrammarProgressRepository = () => ({
  countTestSubmissions: vi.fn<GrammarProgressRepository["countTestSubmissions"]>().mockResolvedValue([]),
  findActivityByClientId: vi.fn<GrammarProgressRepository["findActivityByClientId"]>().mockResolvedValue(null),
  findLatestActivityCreatedAt: vi.fn<GrammarProgressRepository["findLatestActivityCreatedAt"]>().mockResolvedValue(null),
  findProgress: vi.fn<GrammarProgressRepository["findProgress"]>().mockResolvedValue(null),
  findProgressList: vi.fn<GrammarProgressRepository["findProgressList"]>().mockResolvedValue([]),
  findSectionAnswers: vi.fn<GrammarProgressRepository["findSectionAnswers"]>().mockResolvedValue([]),
  findTestSubmissions: vi.fn<GrammarProgressRepository["findTestSubmissions"]>().mockResolvedValue([]),
  insertActivity: vi.fn<GrammarProgressRepository["insertActivity"]>().mockImplementation(async (input) => ({ id: 200, ...input, updatedAt: input.createdAt })),
  insertProgressIfAbsent: vi.fn<GrammarProgressRepository["insertProgressIfAbsent"]>().mockResolvedValue(undefined),
  markCompleted: vi.fn<GrammarProgressRepository["markCompleted"]>().mockResolvedValue(true),
  saveTestProgress: vi.fn<GrammarProgressRepository["saveTestProgress"]>().mockResolvedValue(undefined),
})

export const createGrammarProgressRepo = () => {
  const grammarContentRepository = createMockGrammarContentRepository()
  grammarContentRepository.findSection.mockImplementation(async (sectionKey) => (sectionKey === ALPHA_ONE.key ? ALPHA_ONE : null))
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  const transactionRunner: TransactionRunner = { run: vi.fn(async (fn) => fn(TX)) }
  return {
    grammarContentRepository,
    grammarProgressRepository: createMockGrammarProgressRepository(),
    learningPathRepository: createMockLearningPathRepository(),
    learningRecordRepository: createMockLearningRecordRepository(),
    streakRescueRepository: createMockStreakRescueRepository(),
    transactionRunner,
    userRepository,
  }
}

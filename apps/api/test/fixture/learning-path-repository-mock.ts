import type { LearningPathCompletionWithPassage, LearningPathRepository } from "../../src/repository"

/**
 * 既定は埋まったマスが無い。insertCompletions は渡された行を入ったものとして（id を振って）返す
 */
export const createMockLearningPathRepository = () => ({
  countVocabularyReviewsSince: vi.fn<LearningPathRepository["countVocabularyReviewsSince"]>().mockResolvedValue(0),
  findCompletions: vi.fn<LearningPathRepository["findCompletions"]>().mockResolvedValue([]),
  findVocabularyReviewId: vi.fn<LearningPathRepository["findVocabularyReviewId"]>().mockResolvedValue(null),
  insertCompletions: vi.fn<LearningPathRepository["insertCompletions"]>().mockImplementation(async (inputs) =>
    inputs.map((input, index) => ({
      id: 1000 + index,
      celebratedAt: null,
      completedAt: input.completedAt,
      readingAttemptId: input.readingAttemptId,
      tileKey: input.tileKey,
      tileKind: input.tileKind,
      vocabularyReviewId: input.vocabularyReviewId,
    }))),
  markCelebrated: vi.fn<LearningPathRepository["markCelebrated"]>().mockResolvedValue([]),
})

/**
 * 既定は 2026-12-04T01:00Z に埋まった、演出待ちの準備運動の 1 マス目（挑戦 11、問題 42）
 */
export const buildPathCompletion = (overrides: Partial<LearningPathCompletionWithPassage> = {}): LearningPathCompletionWithPassage => ({
  id: 1,
  celebratedAt: null,
  completedAt: new Date("2026-12-04T01:00:00.000Z"),
  passageId: 42,
  readingAttemptId: 11,
  tileKey: "warmup.reading-1",
  tileKind: "reading",
  vocabularyReviewId: null,
  ...overrides,
})

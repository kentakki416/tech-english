import type { LearningPathCompletion } from "@repo/domain"

import type { LearningPathRepository } from "../../src/repository"

/**
 * 既定は埋まったマスが無い。insertCompletions は渡された行を入ったものとして（id を振って）返す
 */
export const createMockLearningPathRepository = () => ({
  findCompletions: vi.fn<LearningPathRepository["findCompletions"]>().mockResolvedValue([]),
  insertCompletions: vi.fn<LearningPathRepository["insertCompletions"]>().mockImplementation(async (inputs) =>
    inputs.map((input, index) => ({
      id: 1000 + index,
      celebratedAt: null,
      completedAt: input.completedAt,
      grammarActivityId: input.grammarActivityId,
      tileKey: input.tileKey,
      tileKind: input.tileKind,
      userId: input.userId,
      createdAt: input.completedAt,
      updatedAt: input.completedAt,
    }))),
  markCelebrated: vi.fn<LearningPathRepository["markCelebrated"]>().mockResolvedValue([]),
})

/**
 * 既定は 2026-12-04T01:00Z に埋まった、演出待ちの文法の節のマス
 */
export const buildPathCompletion = (overrides: Partial<LearningPathCompletion> = {}): LearningPathCompletion => ({
  id: 1,
  celebratedAt: null,
  completedAt: new Date("2026-12-04T01:00:00.000Z"),
  grammarActivityId: null,
  tileKey: "passive-voice.basics",
  tileKind: "grammar_section",
  userId: 1,
  createdAt: new Date("2026-12-04T01:00:00.000Z"),
  updatedAt: new Date("2026-12-04T01:00:00.000Z"),
  ...overrides,
})

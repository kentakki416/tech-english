import type { LearningPathCompletion } from "@repo/domain"

import type { LearningPathRepository } from "../../src/repository"

/**
 * LearningPathRepository のメソッドを vi.fn にしたモックを作る。既定では findCompletions が埋まったマスの無い空の配列を返し、
 * insertCompletions は渡された行を入ったものとして（id を 1000 から振って）返す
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
 * 学習パスの埋まったマス（LearningPathCompletion）を作る。既定はユーザー 7 の文法の節のマスが 2026-12-04T01:00Z に埋まった演出待ちのもので、overrides で項目を上書きする
 */
export const buildPathCompletion = (overrides: Partial<LearningPathCompletion> = {}): LearningPathCompletion => ({
  id: 1,
  celebratedAt: null,
  completedAt: new Date("2026-12-04T01:00:00.000Z"),
  grammarActivityId: null,
  tileKey: "passive-voice.basics",
  tileKind: "grammar_section",
  userId: 7,
  createdAt: new Date("2026-12-04T01:00:00.000Z"),
  updatedAt: new Date("2026-12-04T01:00:00.000Z"),
  ...overrides,
})

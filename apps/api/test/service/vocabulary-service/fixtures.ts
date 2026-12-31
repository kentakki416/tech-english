import type { User } from "@repo/domain"

import type { UserRepository, UserSubscriptionRepository, VocabularyEncounter, VocabularyRepository } from "../../../src/repository"
import { PASSAGE_BLOCKS } from "../../fixture/passage-content"

/**
 * Asia/Tokyo では 2026-10-15、UTC では 2026-10-14
 */
export const FIXED_NOW = new Date("2026-10-14T15:30:00.000Z")

export const USER: User = {
  id: 7,
  avatarUrl: null,
  email: "learner@example.com",
  name: "Learner",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  updatedAt: new Date("2026-09-01T00:00:00.000Z"),
}

/**
 * UserRepository の mock を作る。findById はテストのユーザーを、lockUser はロックを取れた（true）を返す
 */
export const createMockUserRepository = () => ({
  create: vi.fn<UserRepository["create"]>(),
  deleteById: vi.fn<UserRepository["deleteById"]>(),
  findByEmail: vi.fn<UserRepository["findByEmail"]>(),
  findById: vi.fn<UserRepository["findById"]>().mockResolvedValue(USER),
  findForAdmin: vi.fn<UserRepository["findForAdmin"]>(),
  lockUser: vi.fn<UserRepository["lockUser"]>().mockResolvedValue(true),
  updateProfile: vi.fn<UserRepository["updateProfile"]>(),
  updateTimezone: vi.fn<UserRepository["updateTimezone"]>(),
})

/**
 * UserSubscriptionRepository の mock を作る。既定は行が無い（Free）
 */
export const createMockUserSubscriptionRepository = () => ({
  findByUserId: vi.fn<UserSubscriptionRepository["findByUserId"]>().mockResolvedValue(null),
  upsert: vi.fn<UserSubscriptionRepository["upsert"]>(),
})

/**
 * VocabularyRepository の mock を作る。既定はカードも新しい単語も無く、hasEncounter は true（見出し語が出題の候補にある）を返す
 */
export const createMockVocabularyRepository = () => ({
  countCardsAndTodayReviews: vi.fn<VocabularyRepository["countCardsAndTodayReviews"]>().mockResolvedValue({ cardCount: 0, reviewedTodayCount: 0 }),
  findCardByLemma: vi.fn<VocabularyRepository["findCardByLemma"]>().mockResolvedValue(null),
  findDueCards: vi.fn<VocabularyRepository["findDueCards"]>().mockResolvedValue([]),
  findNewEncounters: vi.fn<VocabularyRepository["findNewEncounters"]>().mockResolvedValue([]),
  findReviewedCard: vi.fn<VocabularyRepository["findReviewedCard"]>().mockResolvedValue(null),
  findWords: vi.fn<VocabularyRepository["findWords"]>().mockResolvedValue([]),
  hasEncounter: vi.fn<VocabularyRepository["hasEncounter"]>().mockResolvedValue(true),
  saveReview: vi.fn<VocabularyRepository["saveReview"]>(),
  summarize: vi.fn<VocabularyRepository["summarize"]>().mockResolvedValue({
    dueCount: 0,
    learningCount: 0,
    masteredCount: 0,
    newCount: 0,
    newStartedTodayCount: 0,
    nextDueDate: null,
  }),
})

/**
 * 見出し語 lemma の、辞書の意味だけを持つ出会った場所を作る（本文の 1 文は「logic」で見つかる）
 */
export const buildEncounter = (lemma: string, overrides: Partial<VocabularyEncounter> = {}): VocabularyEncounter => ({
  dictionaryMeaningJa: `${lemma} の意味`,
  glossary: null,
  lemma,
  passage: { blocks: PASSAGE_BLOCKS, id: 5, title: "Synchronizing with Effects" },
  starter: null,
  surface: lemma,
  ...overrides,
})

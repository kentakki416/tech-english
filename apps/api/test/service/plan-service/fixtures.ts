import type { User, UserSubscription } from "@repo/domain"

import type { UserRepository, UserSubscriptionRepository } from "../../../src/repository"
import { createMockReadingAttemptRepository as createBaseMockReadingAttemptRepository } from "../../fixture/passage-repository-mock"

export const FIXED_NOW = new Date("2026-10-10T15:30:00.000Z")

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
 * 既定は期限なしの Pro（FIXED_NOW より前に始まった）
 */
export const buildUserSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  endsAt: null,
  note: "テスター",
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-10-01T00:00:00.000Z"),
  userId: USER.id,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
  ...overrides,
})

/**
 * UserRepository の mock を作る。既定は USER が居る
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
})

/**
 * ReadingAttemptRepository の mock を作る。既定は今日始めた新しい問題が 0
 */
export const createMockReadingAttemptRepository = () => {
  const repository = createBaseMockReadingAttemptRepository()
  repository.countNewPassagesStartedOn.mockResolvedValue(0)
  return repository
}

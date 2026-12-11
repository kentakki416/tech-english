import type { User, UserGoal } from "@repo/domain"

import type { UpsertUserGoalInput, UserGoalRepository, UserRepository } from "../../../src/repository"

export const USER: User = {
  id: 7,
  avatarUrl: null,
  email: "learner@example.com",
  name: "Learner",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  updatedAt: new Date("2026-09-01T00:00:00.000Z"),
}

export const GOAL_INPUT: UpsertUserGoalInput = {
  goalText: "英語の公式ドキュメントを辞書なしで読めるようになる",
  targetDate: "2027-03-31",
  weeklyMetric: "passages",
  weeklyTarget: 5,
}

/**
 * USER の週の目標（内容は GOAL_INPUT）を作る。overrides の項目で上書きする
 */
export const buildUserGoal = (overrides: Partial<UserGoal> = {}): UserGoal => ({
  id: 1,
  ...GOAL_INPUT,
  userId: USER.id,
  createdAt: new Date("2026-10-01T00:00:00.000Z"),
  updatedAt: new Date("2026-10-01T00:00:00.000Z"),
  ...overrides,
})

/**
 * UserRepository のモックを作る。lockUser は既定で true（行を取れた）を返す
 */
export const createMockUserRepository = () => ({
  create: vi.fn<UserRepository["create"]>(),
  deleteById: vi.fn<UserRepository["deleteById"]>(),
  findByEmail: vi.fn<UserRepository["findByEmail"]>(),
  findById: vi.fn<UserRepository["findById"]>(),
  findForAdmin: vi.fn<UserRepository["findForAdmin"]>(),
  lockUser: vi.fn<UserRepository["lockUser"]>().mockResolvedValue(true),
  updateProfile: vi.fn<UserRepository["updateProfile"]>(),
  updateTimezone: vi.fn<UserRepository["updateTimezone"]>(),
})

/**
 * UserGoalRepository のモックを作る
 */
export const createMockUserGoalRepository = () => ({
  findByUserId: vi.fn<UserGoalRepository["findByUserId"]>(),
  upsertByUserId: vi.fn<UserGoalRepository["upsertByUserId"]>(),
})

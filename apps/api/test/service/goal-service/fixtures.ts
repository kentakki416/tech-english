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

/**
 * 月・水・金に 30 分ずつ学ぶ予定（週の目標は 90 分）
 */
export const GOAL_INPUT: UpsertUserGoalInput = {
  goalText: "英語の公式ドキュメントを辞書なしで読めるようになる",
  studySchedule: { dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] },
  targetDate: "2027-03-31",
}

/**
 * USER の目標（内容は GOAL_INPUT）を作る。overrides の項目で上書きする
 */
export const buildUserGoal = (overrides: Partial<UserGoal> = {}): UserGoal => ({
  id: 1,
  ...GOAL_INPUT,
  studyScheduleUpdatedAt: new Date("2026-10-01T00:00:00.000Z"),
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

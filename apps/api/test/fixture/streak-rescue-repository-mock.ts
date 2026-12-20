import type { StreakRescue } from "@repo/domain"

import type { StreakRescueRepository } from "../../src/repository"

/**
 * StreakRescueRepository のメソッドを vi.fn にしたモックを作る。既定では findByUserId が救済の無い空の配列を、insertEarned が入ったものとして true を返す
 */
export const createMockStreakRescueRepository = () => ({
  findByUserId: vi.fn<StreakRescueRepository["findByUserId"]>().mockResolvedValue([]),
  insertEarned: vi.fn<StreakRescueRepository["insertEarned"]>().mockResolvedValue(true),
  markUsed: vi.fn<StreakRescueRepository["markUsed"]>().mockResolvedValue(undefined),
})

/**
 * 連続学習の救済（StreakRescue）を作る。既定はユーザー 7 に 2026-11-20 に連続日数で増えた未使用の救済で、overrides で項目を上書きする
 */
export const buildStreakRescue = (overrides: Partial<StreakRescue> = {}): StreakRescue => ({
  id: 1,
  earnedOn: "2026-11-20",
  reason: "streak",
  usedOn: null,
  userId: 7,
  createdAt: new Date("2026-11-20T03:00:00.000Z"),
  updatedAt: new Date("2026-11-20T03:00:00.000Z"),
  ...overrides,
})

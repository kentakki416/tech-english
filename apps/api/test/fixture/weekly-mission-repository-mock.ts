import type { WeeklyMission } from "@repo/domain"

import type { WeeklyMissionRepository } from "../../src/repository"

/**
 * WeeklyMissionRepository のメソッドを vi.fn にしたモックを作る。既定では findByWeek がその週の行は無いとして null を、
 * insertIfAbsent が渡した課題の数で作った行を返す
 */
export const createMockWeeklyMissionRepository = () => ({
  findByWeek: vi.fn<WeeklyMissionRepository["findByWeek"]>().mockResolvedValue(null),
  insertIfAbsent: vi.fn<WeeklyMissionRepository["insertIfAbsent"]>().mockImplementation(async (input) => buildWeeklyMission(input)),
  markCompleted: vi.fn<WeeklyMissionRepository["markCompleted"]>().mockResolvedValue(undefined),
})

/**
 * 週のミッション（WeeklyMission）を作る。既定はユーザー 7 の 2026-12-07 の週の未達成のミッション（課題は読解 2 問・単語 20 枚・文法 2 つ）で、overrides で項目を上書きする
 */
export const buildWeeklyMission = (overrides: Partial<WeeklyMission> = {}): WeeklyMission => ({
  id: 1,
  completedActivityKey: null,
  completedAt: null,
  rescueEarned: false,
  targets: { grammar: 2, reading: 2, vocabulary: 20 },
  userId: 7,
  weekStart: "2026-12-07",
  createdAt: new Date("2026-12-07T03:00:00.000Z"),
  updatedAt: new Date("2026-12-07T03:00:00.000Z"),
  ...overrides,
})

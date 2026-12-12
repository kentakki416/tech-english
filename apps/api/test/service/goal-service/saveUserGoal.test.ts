import { STUDY_WEEKDAYS } from "@repo/domain"

import { saveUserGoal } from "../../../src/service/goal-service"

import { buildUserGoal, createMockUserGoalRepository, createMockUserRepository, GOAL_INPUT, USER } from "./fixtures"

const EVERY_DAY = [...STUDY_WEEKDAYS]

/**
 * saveUserGoal に渡す repo（UserGoalRepository と UserRepository の mock）を作る。ユーザーは居て、upsertByUserId は保存した目標を返す
 */
const setup = () => {
  const repo = { userGoalRepository: createMockUserGoalRepository(), userRepository: createMockUserRepository() }
  repo.userRepository.findById.mockResolvedValue(USER)
  repo.userGoalRepository.upsertByUserId.mockImplementation(async (_userId, data) => buildUserGoal(data))
  return repo
}

describe("saveUserGoal", () => {
  describe("正常系", () => {
    it("予定で受けたら、曜日を月曜からの順に並べて upsertByUserId を呼び、保存後の目標を ok で返す。今の目標は読まない", async () => {
      const repo = setup()

      const result = await saveUserGoal(
        USER.id,
        { goalText: GOAL_INPUT.goalText, studySchedule: { dailyMinutes: 30, weekdays: ["fri", "mon", "wed"] }, targetDate: GOAL_INPUT.targetDate },
        repo,
      )

      expect(result).toEqual({ ok: true, value: buildUserGoal(GOAL_INPUT) })
      expect(repo.userRepository.findById).toHaveBeenCalledWith(USER.id)
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, GOAL_INPUT)
      expect(repo.userGoalRepository.findByUserId).not.toHaveBeenCalled()
    })

    it("すべての項目が null でも保存する（予定を消す）", async () => {
      const repo = setup()
      const input = { goalText: null, studySchedule: null, targetDate: null }

      const result = await saveUserGoal(USER.id, input, repo)

      expect(result).toEqual({ ok: true, value: buildUserGoal(input) })
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, input)
    })

    it("週の目標で受け、今の予定から出る週の目標（90 分）と同じなら、今の予定のまま保存する", async () => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(buildUserGoal())

      const result = await saveUserGoal(
        USER.id,
        { goalText: "目標の文だけ直す", targetDate: null, weeklyGoal: { metric: "minutes", target: 90 } },
        repo,
      )

      expect(result.ok).toBe(true)
      expect(repo.userGoalRepository.findByUserId).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, {
        goalText: "目標の文だけ直す",
        studySchedule: GOAL_INPUT.studySchedule,
        targetDate: null,
      })
    })

    it.each([
      ["今の予定から出る週の目標と違う", buildUserGoal(), { metric: "minutes", target: 60 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
      ["目標がまだ無い", null, { metric: "minutes", target: 60 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
      ["問題数の週の目標", buildUserGoal(), { metric: "passages", target: 5 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
      ["週の目標が無い", buildUserGoal(), null, null],
    ] as const)("週の目標で受け、%s なら、週の目標を予定に直して保存する", async (_label, current, weeklyGoal, studySchedule) => {
      const repo = setup()
      repo.userGoalRepository.findByUserId.mockResolvedValue(current)

      const result = await saveUserGoal(USER.id, { goalText: null, targetDate: null, weeklyGoal }, repo)

      expect(result.ok).toBe(true)
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, { goalText: null, studySchedule, targetDate: null })
    })
  })

  describe("異常系", () => {
    it("ユーザーが存在しなければ UNAUTHORIZED（401）で、目標を読まず upsertByUserId も呼ばない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await saveUserGoal(999, { goalText: null, targetDate: null, weeklyGoal: { metric: "minutes", target: 60 } }, repo)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.userGoalRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.userGoalRepository.upsertByUserId).not.toHaveBeenCalled()
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.userGoalRepository.upsertByUserId.mockRejectedValue(new Error("Database connection failed"))

      await expect(saveUserGoal(USER.id, GOAL_INPUT, repo)).rejects.toThrow()
    })
  })
})

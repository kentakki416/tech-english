import { saveUserGoal } from "../../../src/service/goal-service"

import { buildUserGoal, createMockUserGoalRepository, createMockUserRepository, GOAL_INPUT, USER } from "./fixtures"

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
    it("曜日を月曜からの順に並べて upsertByUserId を呼び、保存後の目標を ok で返す", async () => {
      const repo = setup()

      const result = await saveUserGoal(
        {
          data: { goalText: GOAL_INPUT.goalText, studySchedule: { dailyMinutes: 30, weekdays: ["fri", "mon", "wed"] }, targetDate: GOAL_INPUT.targetDate },
          userId: USER.id,
        },
        repo,
      )

      expect(result).toEqual({ ok: true, value: buildUserGoal(GOAL_INPUT) })
      expect(repo.userRepository.findById).toHaveBeenCalledWith(USER.id)
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, GOAL_INPUT)
    })

    it("すべての項目が null でも保存する（予定を消す）", async () => {
      const repo = setup()
      const input = { goalText: null, studySchedule: null, targetDate: null }

      const result = await saveUserGoal({ data: input, userId: USER.id }, repo)

      expect(result).toEqual({ ok: true, value: buildUserGoal(input) })
      expect(repo.userGoalRepository.upsertByUserId).toHaveBeenCalledWith(USER.id, input)
    })
  })

  describe("異常系", () => {
    it("ユーザーが存在しなければ UNAUTHORIZED（401）で、upsertByUserId を呼ばない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await saveUserGoal({ data: GOAL_INPUT, userId: 999 }, repo)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.userGoalRepository.upsertByUserId).not.toHaveBeenCalled()
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.userGoalRepository.upsertByUserId.mockRejectedValue(new Error("Database connection failed"))

      await expect(saveUserGoal({ data: GOAL_INPUT, userId: USER.id }, repo)).rejects.toThrow()
    })
  })
})

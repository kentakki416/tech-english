import { acknowledgePathCelebrations } from "../../../src/service/learning-path-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

const USER_ID = 7

const NOW = new Date("2026-12-04T03:00:00.000Z")

const setup = () => ({ learningPathRepository: createMockLearningPathRepository() })

describe("acknowledgePathCelebrations", () => {
  describe("正常系", () => {
    it("重なったキーを 1 つにして今の時刻で記録し、実際に記録した行を返す", async () => {
      const repo = setup()
      const marked = [buildPathCompletion({ celebratedAt: NOW })]
      repo.learningPathRepository.markCelebrated.mockResolvedValue(marked)

      const result = await acknowledgePathCelebrations(
        USER_ID,
        ["passive-voice.basics", "passive-voice.test", "passive-voice.basics"],
        repo,
        { now: NOW },
      )

      expect(result).toEqual({ ok: true, value: marked })
      expect(repo.learningPathRepository.markCelebrated).toHaveBeenCalledWith(USER_ID, ["passive-voice.basics", "passive-voice.test"], NOW)
    })
  })

  describe("異常系", () => {
    it("演出済み・知らないキーだけなら、記録した行が無いまま成功する", async () => {
      const repo = setup()

      const result = await acknowledgePathCelebrations(USER_ID, ["removed.basics"], repo, { now: NOW })

      expect(result).toEqual({ ok: true, value: [] })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.markCelebrated.mockRejectedValue(new Error("Database connection failed"))

      await expect(acknowledgePathCelebrations(USER_ID, ["passive-voice.basics"], repo, { now: NOW })).rejects.toThrow()
    })
  })
})

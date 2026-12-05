import { getLearningPath } from "../../../src/service/learning-path-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

const USER_ID = 7

const setup = () => ({ learningPathRepository: createMockLearningPathRepository() })

describe("getLearningPath", () => {
  describe("正常系", () => {
    it("文法のユニットが無い間は、ユニットも現在地も無く、全部完了とも言わず、埋まったマスを primary から読む", async () => {
      const repo = setup()

      const result = await getLearningPath(USER_ID, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          pendingCelebrationTileKeys: [],
          progress: { currentTile: null, currentTileStartedAt: null, isCompleted: false, units: [] },
        },
      })
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER_ID, { fromPrimary: true })
    })
  })

  describe("異常系", () => {
    it("今のユニットに無いキーの演出待ちの行は、演出待ちにも現在地にも出さない", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1 }),
        buildPathCompletion({ id: 2, tileKey: "passive-voice.test", tileKind: "grammar_test" }),
      ])

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.ok && result.value.progress).toEqual({ currentTile: null, currentTileStartedAt: null, isCompleted: false, units: [] })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(getLearningPath(USER_ID, repo)).rejects.toThrow()
    })
  })
})

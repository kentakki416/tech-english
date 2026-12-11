import { getLearningPath } from "../../../src/service/learning-path-service"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

const USER_ID = 7

/**
 * GrammarContentRepository と LearningPathRepository の mock を持つ repo を作る
 */
const setup = () => ({
  grammarContentRepository: createMockGrammarContentRepository(),
  learningPathRepository: createMockLearningPathRepository(),
})

describe("getLearningPath", () => {
  describe("正常系", () => {
    it("新しいユーザーは、見える第 1 章のユニットの 1 つめの節が現在地で、埋まったマスを primary から読む", async () => {
      const repo = setup()

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.value.progress.currentTile).toMatchObject({ key: "alpha.one", kind: "grammar_section", sectionKind: "read" })
      expect(result.value.progress.units.map((unit) => ({ chapterKey: unit.unit.chapterKey, tileKeys: unit.tiles.map((tile) => tile.tile.key) }))).toEqual([
        { chapterKey: "alpha", tileKeys: ["alpha.one", "alpha.two", "alpha.test"] },
      ])
      expect(repo.grammarContentRepository.getCatalog).toHaveBeenCalledTimes(1)
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER_ID, { fromPrimary: true })
    })

    it("演出済みの行を除いた演出待ちを埋まった順に返し、全部のマスが埋まれば全部完了にする", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, completedAt: new Date("2026-12-04T01:00:00.000Z"), tileKey: "alpha.one" }),
        buildPathCompletion({ id: 2, celebratedAt: new Date("2026-12-04T01:30:00.000Z"), completedAt: new Date("2026-12-04T01:10:00.000Z"), tileKey: "alpha.two" }),
        buildPathCompletion({ id: 3, completedAt: new Date("2026-12-04T02:00:00.000Z"), tileKey: "alpha.test", tileKind: "grammar_test" }),
      ])

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual(["alpha.one", "alpha.test"])
      expect(result.ok && result.value.progress).toMatchObject({ currentTile: null, isCompleted: true })
    })
  })

  describe("異常系", () => {
    it("見える章が無ければ（本番で全部の章が下書き）、ユニットも現在地も無く、全部完了とも言わない", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue({ parts: [] })

      const result = await getLearningPath(USER_ID, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          pendingCelebrationTileKeys: [],
          progress: { currentTile: null, currentTileStartedAt: null, isCompleted: false, units: [] },
        },
      })
    })

    it("今のユニットに無いキーの演出待ちの行は、演出待ちにも現在地にも出さない", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, tileKey: "passive-voice.basics" }),
        buildPathCompletion({ id: 2, tileKey: "beta.test", tileKind: "grammar_test" }),
      ])

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.ok && result.value.progress.currentTile).toMatchObject({ key: "alpha.one" })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(getLearningPath(USER_ID, repo)).rejects.toThrow()
    })
  })
})

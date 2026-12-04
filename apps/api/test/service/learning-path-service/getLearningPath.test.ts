import { getLearningPath } from "../../../src/service/learning-path-service"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

const USER_ID = 7

const setup = () => ({ learningPathRepository: createMockLearningPathRepository() })

describe("getLearningPath", () => {
  describe("正常系", () => {
    it("何も埋まっていなければ最初のマスが現在地で、演出待ちは無く、埋まったマスを primary から読む", async () => {
      const repo = setup()

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.value.progress.currentTile?.key).toBe("warmup.reading-1")
      expect(result.value.progress.units.flatMap((unit) => unit.tiles.map((tile) => tile.state))).toEqual([
        "current",
        "upcoming",
        "upcoming",
        "upcoming",
        "upcoming",
      ])
      expect(result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.value.passageIdByTileKey).toEqual(new Map())
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER_ID, { fromPrimary: true })
    })

    it("埋まったマスの演出待ちを、読んだ順（completed_at, id）に返し、読解のマスの問題を引けるようにする", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, passageId: 42 }),
        buildPathCompletion({
          id: 2,
          passageId: null,
          readingAttemptId: null,
          tileKey: "warmup.vocabulary-1",
          tileKind: "vocabulary",
          vocabularyReviewId: 501,
        }),
      ])

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual(["warmup.reading-1", "warmup.vocabulary-1"])
      expect(result.ok && result.value.progress.currentTile?.key).toBe("warmup.reading-2")
      expect(result.ok && result.value.passageIdByTileKey).toEqual(
        new Map([
          ["warmup.reading-1", 42],
          ["warmup.vocabulary-1", null],
        ]),
      )
    })
  })

  describe("異常系", () => {
    it("演出済みのマスと、定義に無いキーのマスは演出待ちに入れない", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildPathCompletion({ id: 1, celebratedAt: new Date("2026-12-04T01:05:00.000Z") }),
        buildPathCompletion({ id: 2, readingAttemptId: 12, tileKey: "removed.reading-9" }),
      ])

      const result = await getLearningPath(USER_ID, repo)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.ok && result.value.progress.currentTile?.key).toBe("warmup.vocabulary-1")
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(getLearningPath(USER_ID, repo)).rejects.toThrow()
    })
  })
})

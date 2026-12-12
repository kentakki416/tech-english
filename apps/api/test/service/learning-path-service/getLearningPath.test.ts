import { getLearningPath } from "../../../src/service/learning-path-service"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { buildCatalogWithProAlpha } from "../grammar-progress-service/fixtures"
import { buildUserSubscription, createMockUserSubscriptionRepository } from "../plan-service/fixtures"

const USER_ID = 7

const DEPS = { now: new Date("2026-12-04T03:00:00.000Z"), promoProUntil: null }

/**
 * GrammarContentRepository・LearningPathRepository・UserSubscriptionRepository（行が無いので Free）の mock を持つ repo を作る
 */
const setup = () => ({
  grammarContentRepository: createMockGrammarContentRepository(),
  learningPathRepository: createMockLearningPathRepository(),
  userSubscriptionRepository: createMockUserSubscriptionRepository(),
})

describe("getLearningPath", () => {
  describe("正常系", () => {
    it("新しいユーザーは、見える第 1 章のユニットの 1 つめの節が現在地で、埋まったマスを primary から読む", async () => {
      const repo = setup()

      const result = await getLearningPath(USER_ID, repo, DEPS)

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

      const result = await getLearningPath(USER_ID, repo, DEPS)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual(["alpha.one", "alpha.test"])
      expect(result.ok && result.value.progress).toMatchObject({ currentTile: null, isCompleted: true })
    })

    it("Free では、Pro の章のユニットのマスを鍵にし、現在地にしない", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())

      const result = await getLearningPath(USER_ID, repo, DEPS)

      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER_ID)
      expect(result.ok && result.value.progress.currentTile).toBeNull()
      expect(result.ok && result.value.progress.units[0].tiles.map((tile) => tile.state)).toEqual(["locked", "locked", "locked"])
    })

    it("Pro の購読があれば、Pro の章のユニットに鍵をかけない", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER_ID }))

      const result = await getLearningPath(USER_ID, repo, DEPS)

      expect(result.ok && result.value.progress.currentTile).toMatchObject({ key: "alpha.one" })
      expect(result.ok && result.value.progress.units[0].tiles.map((tile) => tile.state)).toEqual(["current", "upcoming", "upcoming"])
    })
  })

  describe("異常系", () => {
    it("見える章が無ければ（本番で全部の章が下書き）、ユニットも現在地も無く、全部完了とも言わない", async () => {
      const repo = setup()
      repo.grammarContentRepository.getCatalog.mockResolvedValue({ parts: [] })

      const result = await getLearningPath(USER_ID, repo, DEPS)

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

      const result = await getLearningPath(USER_ID, repo, DEPS)

      expect(result.ok && result.value.pendingCelebrationTileKeys).toEqual([])
      expect(result.ok && result.value.progress.currentTile).toMatchObject({ key: "alpha.one" })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockRejectedValue(new Error("Database connection failed"))

      await expect(getLearningPath(USER_ID, repo, DEPS)).rejects.toThrow()
    })
  })
})

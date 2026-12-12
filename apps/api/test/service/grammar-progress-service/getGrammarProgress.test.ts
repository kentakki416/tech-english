import { getGrammarProgress } from "../../../src/service/grammar-progress-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { buildUserSubscription } from "../plan-service/fixtures"

import { buildCatalogWithProAlpha, buildProgress, createGrammarProgressRepo, FIXED_NOW, USER } from "./fixtures"

const DEPS = { now: FIXED_NOW, promoProUntil: null }

describe("getGrammarProgress", () => {
  describe("正常系", () => {
    it("見える節の行と、見える章の章末テストの行に分け、章末テストは採点の回数と合格を足す", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedActivityId: 1, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount: 2, sectionKey: "alpha.one" }),
        buildProgress({ completedActivityId: 9, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount: 3, exerciseCount: 3, sectionKey: "alpha.test" }),
        buildProgress({ exerciseCount: 2, sectionKey: "alpha.two" }),
      ])
      repo.grammarProgressRepository.countTestSubmissions.mockResolvedValue([{ sectionKey: "alpha.test", submissionCount: 2 }])

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          lockedChapterKeys: [],
          sections: [
            buildProgress({ completedActivityId: 1, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount: 2, sectionKey: "alpha.one" }),
            buildProgress({ exerciseCount: 2, sectionKey: "alpha.two" }),
          ],
          tests: [{ bestCorrectCount: 3, chapterKey: "alpha", completedAt: FIXED_NOW, exerciseCount: 3, isPassed: true, submissionCount: 2 }],
        },
      })
    })

    it.each([
      ["7 / 10 は合格（境界値）", 7, true],
      ["6 / 10 は不合格", 6, false],
    ])("章末テストの合格は最高点で決める: %s", async (_label, correctCount, isPassed) => {
      const repo = createGrammarProgressRepo()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildGrammarCatalogFixture({ testExerciseCount: 10 }))
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedActivityId: 9, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount, exerciseCount: 10, sectionKey: "alpha.test" }),
      ])

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(result.ok && result.value.tests.map((test) => test.isPassed)).toEqual([isPassed])
    })

    it("Free では、Pro の章のキーを鍵の章に入れる", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(result.ok && result.value.lockedChapterKeys).toEqual(["alpha"])
    })

    it("Pro の購読があれば、Pro の章にも鍵をかけない", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(result.ok && result.value.lockedChapterKeys).toEqual([])
    })

    it("全員 Pro の期間の間は、行が無くても Pro の章に鍵をかけない", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarContentRepository.getCatalog.mockResolvedValue(buildCatalogWithProAlpha())

      const result = await getGrammarProgress(USER.id, repo, { now: FIXED_NOW, promoProUntil: new Date("2026-10-11T00:00:00.000Z") })

      expect(result.ok && result.value.lockedChapterKeys).toEqual([])
    })
  })

  describe("異常系", () => {
    it("見えない節（下書きの章・中身から消えた節）と、見えない章の章末テストの行は返さない", async () => {
      const repo = createGrammarProgressRepo()
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ sectionKey: "alpha.removed" }),
        buildProgress({ sectionKey: "beta.one" }),
        buildProgress({ completedActivityId: 9, completedAt: FIXED_NOW, completedStudyDate: "2026-10-11", correctCount: 2, exerciseCount: 2, sectionKey: "beta.test" }),
      ])

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { lockedChapterKeys: [], sections: [], tests: [] } })
    })

    it("何も始めていなければ空", async () => {
      const repo = createGrammarProgressRepo()

      const result = await getGrammarProgress(USER.id, repo, DEPS)

      expect(result).toEqual({ ok: true, value: { lockedChapterKeys: [], sections: [], tests: [] } })
    })
  })
})

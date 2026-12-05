import type { GrammarActivity } from "../../../src/repository"
import { recordGrammarPathActivity } from "../../../src/service/learning-activity-service"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { buildGrammarActivity, buildProgress, createMockGrammarProgressRepository, TX } from "../grammar-progress-service/fixtures"

import { FIXED_NOW, USER } from "./fixtures"

const DEPS = { tx: TX, userId: USER.id }

const EARLIER = new Date("2026-12-01T00:00:00.000Z")

/**
 * 活動は FIXED_NOW に保存した行
 */
const buildCompleteActivity = (id: number, sectionKey: string): GrammarActivity =>
  buildGrammarActivity({ id, answer: null, exerciseKey: null, isCorrect: null, kind: "complete", sectionKey, createdAt: FIXED_NOW })

const TEST_ACTIVITY = buildGrammarActivity({
  id: 902,
  answer: null,
  correctCount: 0,
  exerciseCount: 3,
  exerciseKey: null,
  isCorrect: null,
  kind: "test",
  sectionKey: "alpha.test",
  createdAt: FIXED_NOW,
})

/**
 * カタログは fixture の章 alpha（alpha.one → alpha.two → alpha.test）。
 * completedKeys は grammar_section_progress の completed_at が入った節・章末テスト、filledKeys は埋まっているマス
 */
const setup = ({ completedKeys = [], filledKeys = [] }: { completedKeys?: string[]; filledKeys?: string[] } = {}) => {
  const grammarProgressRepository = createMockGrammarProgressRepository()
  grammarProgressRepository.findProgressList.mockResolvedValue(
    completedKeys.map((sectionKey) => buildProgress({ completedActivityId: 1, completedAt: EARLIER, sectionKey })),
  )
  const learningPathRepository = createMockLearningPathRepository()
  learningPathRepository.findCompletions.mockResolvedValue(
    filledKeys.map((tileKey, index) => buildPathCompletion({ id: index + 1, completedAt: EARLIER, tileKey })),
  )
  return { grammarContentRepository: createMockGrammarContentRepository(), grammarProgressRepository, learningPathRepository }
}

const listInsertedRows = (repo: ReturnType<typeof setup>) =>
  repo.learningPathRepository.insertCompletions.mock.calls.flatMap(([inputs]) => inputs)

describe("recordGrammarPathActivity", () => {
  describe("正常系", () => {
    it("現在地の節を完了したら、活動の ID と活動の created_at でそのマスを埋め、読み書きを活動の tx に乗せる", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const filled = await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, grammarActivityId: 900, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id }],
        TX,
      )
      expect(repo.learningPathRepository.findCompletions).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(repo.grammarProgressRepository.findProgressList).toHaveBeenCalledWith(USER.id, { tx: TX })
      expect(filled.map((completion) => completion.tileKey)).toEqual(["alpha.one"])
    })

    it("棚で alpha.two を先に終えていて現在地の alpha.one を完了すると、alpha.one を活動で、alpha.two を活動なしで同じ時刻に埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })

      const filled = await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: 900, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id },
        { completedAt: FIXED_NOW, grammarActivityId: null, tileKey: "alpha.two", tileKind: "grammar_section", userId: USER.id },
      ])
      expect(filled.map((completion) => completion.tileKey)).toEqual(["alpha.one", "alpha.two"])
    })

    it("現在地の alpha.one を先に終えていて alpha.two を完了すると、活動の前に alpha.one を続けて埋めてから alpha.two を活動で埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })

      await recordGrammarPathActivity(buildCompleteActivity(901, "alpha.two"), repo, DEPS)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: null, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id },
        { completedAt: FIXED_NOW, grammarActivityId: 901, tileKey: "alpha.two", tileKind: "grammar_section", userId: USER.id },
      ])
    })

    it("節が全部埋まり、現在地の章末テストを採点すると、章末テストのマスを活動で埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"], filledKeys: ["alpha.one", "alpha.two"] })

      await recordGrammarPathActivity(TEST_ACTIVITY, repo, DEPS)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: 902, tileKey: "alpha.test", tileKind: "grammar_test", userId: USER.id },
      ])
    })

    it("全部の節と章末テストを先に終えていて alpha.one を完了すると、マスの数（3 回）まで埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"] })

      const filled = await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(3)
      expect(listInsertedRows(repo).map((row) => [row.tileKey, row.grammarActivityId])).toEqual([
        ["alpha.one", 900],
        ["alpha.two", null],
        ["alpha.test", null],
      ])
      expect(filled).toHaveLength(3)
    })
  })

  describe("異常系", () => {
    it.each([
      ["未到達の節を完了した", { completedKeys: ["alpha.two"] }, "alpha.two"],
      ["もう埋まっている節をもう一度完了した", { completedKeys: ["alpha.one"], filledKeys: ["alpha.one"] }, "alpha.one"],
    ])("%s なら埋めない", async (_label, state, sectionKey) => {
      const repo = setup(state)

      const filled = await recordGrammarPathActivity(buildCompleteActivity(901, sectionKey), repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("答えただけの節（completed_at が NULL）は続けて埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedActivityId: 1, completedAt: EARLIER, sectionKey: "alpha.one" }),
        buildProgress({ sectionKey: "alpha.two" }),
      ])

      await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(listInsertedRows(repo).map((row) => row.tileKey)).toEqual(["alpha.one"])
    })

    it("同じマスを別の活動が先に埋めていた（insertCompletions が空）なら、そこで止めて続けて埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })
      repo.learningPathRepository.insertCompletions.mockResolvedValueOnce([])

      const filled = await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(filled).toEqual([])
    })

    it("確認問題の答えの活動は何も読まず、埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const filled = await recordGrammarPathActivity(buildGrammarActivity({ id: 903, sectionKey: "alpha.one", createdAt: FIXED_NOW }), repo, DEPS)

      expect(repo.learningPathRepository.findCompletions).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("カタログに見える章が無ければ埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.grammarContentRepository.getCatalog.mockResolvedValue({ parts: [] })

      const filled = await recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("insertCompletions の例外はそのまま伝わる（活動のトランザクションごと巻き戻すため）", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.learningPathRepository.insertCompletions.mockRejectedValue(new Error("db down"))

      await expect(recordGrammarPathActivity(buildCompleteActivity(900, "alpha.one"), repo, DEPS)).rejects.toThrow("db down")
    })
  })
})

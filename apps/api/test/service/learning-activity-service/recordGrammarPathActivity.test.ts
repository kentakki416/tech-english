import { filterVisibleGrammarCatalog, type GrammarActivity } from "@repo/domain"

import { recordGrammarPathActivity } from "../../../src/service/learning-activity-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"
import { buildGrammarActivity, buildProgress, createMockGrammarProgressRepository, TX } from "../grammar-progress-service/fixtures"

import { FIXED_NOW, USER } from "./fixtures"

const INPUT = { lockedUnitKeys: new Set<string>(), tx: TX, userId: USER.id }

const EARLIER = new Date("2026-12-01T00:00:00.000Z")

/**
 * 節を完了した活動（kind = complete）を、ID と節のキーを指定して作る。FIXED_NOW に保存した行にする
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

/**
 * setup のカタログを、下書きの章 beta（beta.one → beta.test）・gamma も出したものにする。
 * 章 alpha を鍵で飛ばして beta のマスを埋めた後に鍵が外れると、alpha のマスが取り残しになる
 */
const showDraftChapters = (repo: ReturnType<typeof setup>) => {
  repo.grammarContentRepository.getCatalog.mockResolvedValue(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: true }))
  return repo
}

/**
 * insertCompletions に渡した学習パスの埋まったマスの入力を、呼んだ順に 1 つの配列にして返す
 */
const listInsertedRows = (repo: ReturnType<typeof setup>) =>
  repo.learningPathRepository.insertCompletions.mock.calls.flatMap(([inputs]) => inputs)

describe("recordGrammarPathActivity", () => {
  describe("正常系", () => {
    it("現在地の節を完了したら、活動の ID と活動の created_at でそのマスを埋め、読み書きを活動の tx に乗せる", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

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

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: 900, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id },
        { completedAt: FIXED_NOW, grammarActivityId: null, tileKey: "alpha.two", tileKind: "grammar_section", userId: USER.id },
      ])
      expect(filled.map((completion) => completion.tileKey)).toEqual(["alpha.one", "alpha.two"])
    })

    it("現在地の alpha.one を先に終えていて alpha.two を完了すると、活動の前に alpha.one を続けて埋めてから alpha.two を活動で埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })

      await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(901, "alpha.two") }, repo)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: null, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id },
        { completedAt: FIXED_NOW, grammarActivityId: 901, tileKey: "alpha.two", tileKind: "grammar_section", userId: USER.id },
      ])
    })

    it("節が全部埋まり、現在地の章末テストを採点すると、章末テストのマスを活動で埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"], filledKeys: ["alpha.one", "alpha.two"] })

      await recordGrammarPathActivity({ ...INPUT, activity: TEST_ACTIVITY }, repo)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: 902, tileKey: "alpha.test", tileKind: "grammar_test", userId: USER.id },
      ])
    })

    it("全部の節と章末テストを先に終えていて alpha.one を完了すると、マスの数（3 回）まで埋める", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"] })

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(3)
      expect(listInsertedRows(repo).map((row) => [row.tileKey, row.grammarActivityId])).toEqual([
        ["alpha.one", 900],
        ["alpha.two", null],
        ["alpha.test", null],
      ])
      expect(filled).toHaveLength(3)
    })

    it("鍵の章 alpha を飛ばして beta.one を埋めた後に鍵が外れ、飛ばした alpha.one を完了すると、取り残しの alpha.one を活動で埋める", async () => {
      const repo = showDraftChapters(setup({ completedKeys: ["beta.one", "alpha.one"], filledKeys: ["beta.one"] }))

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: 900, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id },
      ])
      expect(filled.map((completion) => completion.tileKey)).toEqual(["alpha.one"])
    })

    it("取り残しの節を棚で終えていたら、現在地の活動のマスの前に、活動なしで同じ時刻に埋める", async () => {
      const repo = showDraftChapters(setup({ completedKeys: ["beta.one", "alpha.two", "beta.test"], filledKeys: ["beta.one"] }))
      const betaTestActivity = buildGrammarActivity({
        id: 904,
        answer: null,
        correctCount: 2,
        exerciseCount: 2,
        exerciseKey: null,
        isCorrect: null,
        kind: "test",
        sectionKey: "beta.test",
        createdAt: FIXED_NOW,
      })

      await recordGrammarPathActivity({ ...INPUT, activity: betaTestActivity }, repo)

      expect(listInsertedRows(repo)).toEqual([
        { completedAt: FIXED_NOW, grammarActivityId: null, tileKey: "alpha.two", tileKind: "grammar_section", userId: USER.id },
        { completedAt: FIXED_NOW, grammarActivityId: 904, tileKey: "beta.test", tileKind: "grammar_test", userId: USER.id },
      ])
    })
  })

  describe("異常系", () => {
    it("鍵のユニット（今のプランで鍵のかかる章）のマスは現在地にならないので、その節を完了しても埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const { completedTiles: filled } = await recordGrammarPathActivity(
        { ...INPUT, activity: buildCompleteActivity(900, "alpha.one"), lockedUnitKeys: new Set(["alpha"]) },
        repo,
      )

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("鍵の章を飛ばして先のマスを埋めた後も鍵がかかったままなら、飛ばした章の節を完了しても埋めない", async () => {
      const repo = showDraftChapters(setup({ completedKeys: ["beta.one", "alpha.one"], filledKeys: ["beta.one"] }))

      await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one"), lockedUnitKeys: new Set(["alpha", "gamma"]) }, repo)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
    })

    it.each([
      ["未到達の節を完了した", { completedKeys: ["alpha.two"] }, "alpha.two"],
      ["もう埋まっている節をもう一度完了した", { completedKeys: ["alpha.one"], filledKeys: ["alpha.one"] }, "alpha.one"],
    ])("%s なら埋めない", async (_label, state, sectionKey) => {
      const repo = setup(state)

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(901, sectionKey) }, repo)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("答えただけの節（completed_at が NULL）は続けて埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.grammarProgressRepository.findProgressList.mockResolvedValue([
        buildProgress({ completedActivityId: 1, completedAt: EARLIER, sectionKey: "alpha.one" }),
        buildProgress({ sectionKey: "alpha.two" }),
      ])

      await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(listInsertedRows(repo).map((row) => row.tileKey)).toEqual(["alpha.one"])
    })

    it("同じマスを別の活動が先に埋めていた（insertCompletions が空）なら、そこで止めて続けて埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })
      repo.learningPathRepository.insertCompletions.mockResolvedValueOnce([])

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(filled).toEqual([])
    })

    it("確認問題の答えの活動は何も読まず、埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildGrammarActivity({ id: 903, sectionKey: "alpha.one", createdAt: FIXED_NOW }) }, repo)

      expect(repo.learningPathRepository.findCompletions).not.toHaveBeenCalled()
      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("カタログに見える章が無ければ埋めない", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.grammarContentRepository.getCatalog.mockResolvedValue({ parts: [] })

      const { completedTiles: filled } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(filled).toEqual([])
    })

    it("insertCompletions の例外はそのまま伝わる（活動のトランザクションごと巻き戻すため）", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })
      repo.learningPathRepository.insertCompletions.mockRejectedValue(new Error("db down"))

      await expect(recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)).rejects.toThrow("db down")
    })
  })
})

describe("recordGrammarPathActivity（行動イベント）", () => {
  /**
   * テストのユーザーが章 alpha のマスを埋めたときに送る path_tile_completed のイベントを作る
   */
  const buildTileEvent = (activity: string, tileKey: string, tileKind: string) => ({
    name: "path_tile_completed",
    properties: { activity, tile_key: tileKey, tile_kind: tileKind, unit_key: "alpha" },
    source: "api",
    userId: USER.id,
  })

  const UNIT_EVENT = { name: "path_unit_completed", properties: { unit_key: "alpha" }, source: "api", userId: USER.id }

  describe("正常系", () => {
    it("現在地の節のマスを埋めたら、activity が grammar_section_completion の path_tile_completed を 1 つ返す", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(events).toEqual([buildTileEvent("grammar_section_completion", "alpha.one", "grammar_section")])
    })

    it("棚で先に終えていて続けて埋めたマスは activity が auto", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(events).toEqual([
        buildTileEvent("grammar_section_completion", "alpha.one", "grammar_section"),
        buildTileEvent("auto", "alpha.two", "grammar_section"),
      ])
    })

    it("章末テストでユニットの最後のマスを埋めたら、path_unit_completed も返す", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"], filledKeys: ["alpha.one", "alpha.two"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: TEST_ACTIVITY }, repo)

      expect(events).toEqual([buildTileEvent("grammar_test_submission", "alpha.test", "grammar_test"), UNIT_EVENT])
    })

    it("飛ばした章の取り残しのマスを最後まで埋めたら、その章の path_unit_completed も返す", async () => {
      const repo = showDraftChapters(setup({
        completedKeys: ["beta.one", "alpha.one", "alpha.two", "alpha.test"],
        filledKeys: ["beta.one", "alpha.one", "alpha.two"],
      }))

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: TEST_ACTIVITY }, repo)

      expect(events).toEqual([buildTileEvent("grammar_test_submission", "alpha.test", "grammar_test"), UNIT_EVENT])
    })

    it("1 つの活動でユニットのマスを全部埋めても、path_unit_completed はそのユニットで最後に埋めたマスの後に 1 つだけ", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two", "alpha.test"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(events).toEqual([
        buildTileEvent("grammar_section_completion", "alpha.one", "grammar_section"),
        buildTileEvent("auto", "alpha.two", "grammar_section"),
        buildTileEvent("auto", "alpha.test", "grammar_test"),
        UNIT_EVENT,
      ])
    })
  })

  describe("異常系", () => {
    it("ユニットの最後のマスでなければ path_unit_completed を返さない", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"], filledKeys: ["alpha.one"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(901, "alpha.two") }, repo)

      expect(events).toEqual([buildTileEvent("grammar_section_completion", "alpha.two", "grammar_section")])
    })

    it.each([
      ["未到達の節を完了した", { completedKeys: ["alpha.two"] }, "alpha.two"],
      ["もう埋まっている節をもう一度完了した", { completedKeys: ["alpha.one"], filledKeys: ["alpha.one"] }, "alpha.one"],
    ])("%s ならイベントは空", async (_label, state, sectionKey) => {
      const repo = setup(state)

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(901, sectionKey) }, repo)

      expect(events).toEqual([])
    })

    it("同じマスを別の活動が先に埋めていた（insertCompletions が空）ならイベントは空（二重に送らない）", async () => {
      const repo = setup({ completedKeys: ["alpha.one", "alpha.two"] })
      repo.learningPathRepository.insertCompletions.mockResolvedValueOnce([])

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildCompleteActivity(900, "alpha.one") }, repo)

      expect(events).toEqual([])
    })

    it("確認問題の答えの活動ではイベントは空", async () => {
      const repo = setup({ completedKeys: ["alpha.one"] })

      const { events } = await recordGrammarPathActivity({ ...INPUT, activity: buildGrammarActivity({ id: 903, sectionKey: "alpha.one", createdAt: FIXED_NOW }) }, repo)

      expect(events).toEqual([])
    })
  })
})

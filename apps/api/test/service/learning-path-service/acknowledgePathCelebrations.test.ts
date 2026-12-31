import { acknowledgePathCelebrations } from "../../../src/service/learning-path-service"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { buildPathCompletion, createMockLearningPathRepository } from "../../fixture/learning-path-repository-mock"

const USER_ID = 7

const NOW = new Date("2026-12-04T03:00:00.000Z")

/**
 * LearningPathRepository の mock を持つ repo を作る
 */
const setup = () => ({ learningPathRepository: createMockLearningPathRepository() })

/**
 * FakeEventTracker と固定の今の時刻（NOW）を持つ deps を作る
 */
const createDeps = () => ({ eventTracker: new FakeEventTracker(), now: NOW })

describe("acknowledgePathCelebrations", () => {
  describe("正常系", () => {
    it("重なったキーを 1 つにして今の時刻で記録し、実際に記録した行を返す", async () => {
      const repo = setup()
      const marked = [buildPathCompletion({ celebratedAt: NOW })]
      repo.learningPathRepository.markCelebrated.mockResolvedValue(marked)

      const result = await acknowledgePathCelebrations(
        { tileKeys: ["passive-voice.basics", "passive-voice.test", "passive-voice.basics"], userId: USER_ID },
        repo,
        createDeps(),
      )

      expect(result).toEqual({ ok: true, value: marked })
      expect(repo.learningPathRepository.markCelebrated).toHaveBeenCalledWith(USER_ID, ["passive-voice.basics", "passive-voice.test"], NOW)
    })

    it("実際に記録した行ごとに path_celebration_viewed を送る", async () => {
      const repo = setup()
      repo.learningPathRepository.markCelebrated.mockResolvedValue([
        buildPathCompletion({ id: 1, celebratedAt: NOW, tileKey: "passive-voice.basics" }),
        buildPathCompletion({ id: 2, celebratedAt: NOW, tileKey: "passive-voice.test", tileKind: "grammar_test" }),
      ])
      const deps = createDeps()

      await acknowledgePathCelebrations({ tileKeys: ["passive-voice.basics", "passive-voice.test", "removed.basics"], userId: USER_ID }, repo, deps)

      expect(deps.eventTracker.inputs).toEqual([
        { name: "path_celebration_viewed", properties: { tile_key: "passive-voice.basics" }, source: "api", userId: USER_ID },
        { name: "path_celebration_viewed", properties: { tile_key: "passive-voice.test" }, source: "api", userId: USER_ID },
      ])
    })
  })

  describe("異常系", () => {
    it("演出済み・知らないキーだけなら、記録した行が無いまま成功し、イベントを送らない（2 回目の要求で二重に送らない）", async () => {
      const repo = setup()
      const deps = createDeps()

      const result = await acknowledgePathCelebrations({ tileKeys: ["removed.basics"], userId: USER_ID }, repo, deps)

      expect(result).toEqual({ ok: true, value: [] })
      expect(deps.eventTracker.inputs).toEqual([])
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.learningPathRepository.markCelebrated.mockRejectedValue(new Error("Database connection failed"))

      const deps = createDeps()

      await expect(acknowledgePathCelebrations({ tileKeys: ["passive-voice.basics"], userId: USER_ID }, repo, deps)).rejects.toThrow()
      expect(deps.eventTracker.inputs).toEqual([])
    })
  })
})

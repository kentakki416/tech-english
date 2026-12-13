import { getTrialPassage } from "../../../src/service/trial-service"
import { createMockPassageRepository } from "../../fixture/passage-repository-mock"
import { buildAttemptContent, EXPECTED_ATTRIBUTION, EXPECTED_QUESTIONS } from "../attempt-service/fixtures"

import { CANDIDATE_IDS, TODAY_PASSAGE_ID, TOKYO_DEC_13, TRIAL_FILTER, YESTERDAY_PASSAGE_ID } from "./fixtures"

const passageRepository = createMockPassageRepository()
const repo = { passageRepository }

describe("getTrialPassage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    passageRepository.findPublishedIds.mockResolvedValue(CANDIDATE_IDS)
    passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ id: TODAY_PASSAGE_ID, difficulty: 1 }))
  })

  describe("正常系", () => {
    it("公開中の Easy の問題から今日の問題を選び、解答中の形（語義設問の対象語句を除いた用語集・正解を除いた設問）で返す", async () => {
      const result = await getTrialPassage({ now: TOKYO_DEC_13 }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          attribution: EXPECTED_ATTRIBUTION,
          blocks: expect.any(Array),
          glossary: expect.any(Array),
          passage: { id: TODAY_PASSAGE_ID, difficulty: 1, isPublished: true, title: "Synchronizing with Effects", wordCount: 60 },
          questions: EXPECTED_QUESTIONS,
        },
      })
      expect(result.ok && result.value.glossary.map((entry) => entry.id)).toEqual([101, 103])
      expect(passageRepository.findPublishedIds).toHaveBeenCalledWith(TRIAL_FILTER)
      expect(passageRepository.findAttemptContentById).toHaveBeenCalledWith(TODAY_PASSAGE_ID)
    })

    it("本文の単語は用語集の語句だけを押せる（辞書を引く単語は押せない）", async () => {
      const result = await getTrialPassage({ now: TOKYO_DEC_13 }, repo)

      const segments = result.ok ? result.value.blocks.flatMap((block) => block.segments) : []
      expect(segments.filter((segment) => segment.canLookUp).map((segment) => segment.text)).toEqual(["stay in sync with", "opt out of"])
      expect(result.ok && result.value.blocks[0]?.segments).toEqual([
        { canLookUp: false, kind: "word", text: "Synchronizing" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "with" },
        { kind: "space", text: " " },
        { canLookUp: false, kind: "word", text: "Effects" },
      ])
    })

    it.each([
      ["東京で 12-12 の最後の時刻は 12-12 の問題", new Date("2026-12-12T14:59:59.999Z"), YESTERDAY_PASSAGE_ID],
      ["東京で 12-13 になった時刻は 12-13 の問題（境界値）", new Date("2026-12-12T15:00:00.000Z"), TODAY_PASSAGE_ID],
    ])("日付は東京で替わる: %s", async (_label, now, expectedPassageId) => {
      await getTrialPassage({ now }, repo)

      expect(passageRepository.findAttemptContentById).toHaveBeenCalledWith(expectedPassageId)
    })
  })

  describe("異常系", () => {
    it("公開中の Easy の問題が無ければ 404 を返し、問題を読まない", async () => {
      passageRepository.findPublishedIds.mockResolvedValue([])

      const result = await getTrialPassage({ now: TOKYO_DEC_13 }, repo)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(passageRepository.findAttemptContentById).not.toHaveBeenCalled()
    })

    it.each([
      ["候補を読んだ後に非公開に戻された", buildAttemptContent({ id: TODAY_PASSAGE_ID, difficulty: 1, status: "draft" })],
      ["候補を読んだ後に消された", null],
    ])("%s問題は 404 を返す", async (_label, content) => {
      passageRepository.findAttemptContentById.mockResolvedValue(content)

      const result = await getTrialPassage({ now: TOKYO_DEC_13 }, repo)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
    })

    it("Repository の想定外のエラーはそのまま投げる", async () => {
      passageRepository.findPublishedIds.mockRejectedValue(new Error("db down"))

      await expect(getTrialPassage({ now: TOKYO_DEC_13 }, repo)).rejects.toThrow("db down")
    })
  })
})

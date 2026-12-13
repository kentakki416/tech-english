import { gradeTrialPassage } from "../../../src/service/trial-service"
import { QUESTION_ITEMS } from "../../fixture/passage-content"
import { createMockPassageRepository } from "../../fixture/passage-repository-mock"
import { buildAttemptContent, EXPECTED_QUESTIONS } from "../attempt-service/fixtures"

import {
  CANDIDATE_IDS,
  TODAY_PASSAGE_ID,
  TOKYO_DEC_13,
  TRIAL_EVIDENCES,
  TRIAL_FILTER,
  TWO_DAYS_AGO_PASSAGE_ID,
  YESTERDAY_PASSAGE_ID,
} from "./fixtures"

const passageRepository = createMockPassageRepository()
const repo = { passageRepository }

/**
 * 設問 201 は正解、202 は不正解、203 は未回答
 */
const ANSWERS = [
  { questionId: 201, selectedChoiceIndex: 1 },
  { questionId: 202, selectedChoiceIndex: 0 },
]

describe("gradeTrialPassage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    passageRepository.findPublishedIds.mockResolvedValue(CANDIDATE_IDS)
    passageRepository.findAttemptContentById.mockImplementation(async (id) => buildAttemptContent({ id, difficulty: 1 }))
  })

  describe("正常系", () => {
    it("今日の問題の回答を採点し、設問ごとの正誤・正解・解説・本文の根拠（試せる問題の本文の範囲）と正解の数を返す（未回答は不正解）", async () => {
      const result = await gradeTrialPassage({ answers: ANSWERS, now: TOKYO_DEC_13, passageId: TODAY_PASSAGE_ID }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          correctCount: 1,
          questionCount: 3,
          questions: EXPECTED_QUESTIONS.map((question, index) => ({
            ...question,
            correctChoiceIndex: QUESTION_ITEMS[index]?.correctChoiceIndex,
            evidence: TRIAL_EVIDENCES[index],
            explanationJa: QUESTION_ITEMS[index]?.explanationJa,
            isCorrect: index === 0,
            selectedChoiceIndex: [1, 0, null][index],
          })),
        },
      })
      expect(passageRepository.findPublishedIds).toHaveBeenCalledWith(TRIAL_FILTER)
      expect(passageRepository.findAttemptContentById).toHaveBeenCalledWith(TODAY_PASSAGE_ID)
    })

    it("前日の問題も採点する（日付が変わる前に開いた問題）", async () => {
      const result = await gradeTrialPassage({ answers: ANSWERS, now: TOKYO_DEC_13, passageId: YESTERDAY_PASSAGE_ID }, repo)

      expect(result.ok && result.value.correctCount).toBe(1)
      expect(passageRepository.findAttemptContentById).toHaveBeenCalledWith(YESTERDAY_PASSAGE_ID)
    })
  })

  describe("異常系", () => {
    it.each([
      ["2 日前の問題", TWO_DAYS_AGO_PASSAGE_ID],
      ["Easy の公開中の問題でない", 42],
    ])("%sは 404 を返し、問題を読まない", async (_label, passageId) => {
      const result = await gradeTrialPassage({ answers: ANSWERS, now: TOKYO_DEC_13, passageId }, repo)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
      expect(passageRepository.findAttemptContentById).not.toHaveBeenCalled()
    })

    it("候補を読んだ後に非公開に戻された問題は 404 を返す", async () => {
      passageRepository.findAttemptContentById.mockResolvedValue(buildAttemptContent({ id: TODAY_PASSAGE_ID, difficulty: 1, status: "draft" }))

      const result = await gradeTrialPassage({ answers: ANSWERS, now: TOKYO_DEC_13, passageId: TODAY_PASSAGE_ID }, repo)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404, type: "NOT_FOUND" }), ok: false })
    })

    it.each([
      ["問題に無い設問への回答", [{ questionId: 999, selectedChoiceIndex: 0 }], [{ code: "unknown_question", path: ["answers", 0, "question_id"] }]],
      [
        "同じ設問への 2 つ目の回答",
        [{ questionId: 201, selectedChoiceIndex: 0 }, { questionId: 201, selectedChoiceIndex: 1 }],
        [{ code: "duplicate_question", path: ["answers", 1, "question_id"] }],
      ],
    ])("%sがあれば 400 を返す", async (_label, answers, details) => {
      const result = await gradeTrialPassage({ answers, now: TOKYO_DEC_13, passageId: TODAY_PASSAGE_ID }, repo)

      expect(result).toEqual({
        error: expect.objectContaining({ details: details.map((detail) => expect.objectContaining(detail)), statusCode: 400, type: "BAD_REQUEST" }),
        ok: false,
      })
    })

    it("Repository の想定外のエラーはそのまま投げる", async () => {
      passageRepository.findAttemptContentById.mockRejectedValue(new Error("db down"))

      await expect(gradeTrialPassage({ answers: ANSWERS, now: TOKYO_DEC_13, passageId: TODAY_PASSAGE_ID }, repo)).rejects.toThrow("db down")
    })
  })
})

import type { GrammarStudyRecord } from "@repo/domain"

import { getUserStudyHistory } from "../../../src/service/learning-record-service"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"

import { buildSubmittedAttempt, createMockLearningRecordRepository, createMockUserRepository, USER } from "./fixtures"

/**
 * getUserStudyHistory に渡す repo の mock を作る。ユーザー（Asia/Tokyo）は居る
 */
const setup = () => {
  const learningRecordRepository = createMockLearningRecordRepository()
  const userRepository = createMockUserRepository()
  userRepository.findById.mockResolvedValue(USER)
  return { grammarContentRepository: createMockGrammarContentRepository(), learningRecordRepository, userRepository }
}

/**
 * 文法の活動 1 件（節 alpha.one の正解の答え、10-10 の 20:00 JST、30 秒）を作る
 */
const buildGrammarRecord = (overrides: Partial<GrammarStudyRecord> = {}): GrammarStudyRecord => ({
  id: 1,
  activeSeconds: 30,
  correctCount: null,
  exerciseCount: null,
  isCorrect: true,
  kind: "answer",
  sectionKey: "alpha.one",
  studyDate: "2026-10-10",
  createdAt: new Date("2026-10-10T11:00:00.000Z"),
  ...overrides,
})

describe("getUserStudyHistory", () => {
  describe("正常系", () => {
    it("before より前の学習した日を新しい順に limit 日選び、その期間の活動を読む。より前の日が残っていれば nextCursor は返した最後の日", async () => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-05", "2026-10-07", "2026-10-08", "2026-10-10", "2026-10-11"])

      const result = await getUserStudyHistory({ before: "2026-10-11", limit: 2, userId: USER.id }, repo)

      expect(result).toEqual({ ok: true, value: { days: [], nextCursor: "2026-10-08" } })
      expect(repo.learningRecordRepository.findSubmittedAttempts).toHaveBeenCalledWith(USER.id, { range: { from: "2026-10-08", to: "2026-10-10" } })
      expect(repo.learningRecordRepository.findGrammarStudyRecords).toHaveBeenCalledWith(USER.id, { from: "2026-10-08", to: "2026-10-10" })
      expect(repo.learningRecordRepository.summarizeVocabularyByDate).toHaveBeenCalledWith(USER.id, { from: "2026-10-08", to: "2026-10-10" })
    })

    it.each([
      ["before より前の日がちょうど limit 日（境界値）", ["2026-10-07", "2026-10-08", "2026-10-11"], "2026-10-11", { from: "2026-10-07", to: "2026-10-08" }],
      ["before が無ければ最新の日から", ["2026-10-08", "2026-10-10"], undefined, { from: "2026-10-08", to: "2026-10-10" }],
    ])("%s なら nextCursor は null", async (_label, studyDates, before, range) => {
      const repo = setup()
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(studyDates)

      const result = await getUserStudyHistory({ before, limit: 2, userId: USER.id }, repo)

      expect(result.ok && result.value.nextCursor).toBeNull()
      expect(repo.learningRecordRepository.findGrammarStudyRecords).toHaveBeenCalledWith(USER.id, range)
    })

    it("date を渡すとその日だけを読み、学習した日の一覧は読まない", async () => {
      const repo = setup()

      const result = await getUserStudyHistory({ date: "2026-10-10", limit: 10, userId: USER.id }, repo)

      expect(result).toEqual({ ok: true, value: { days: [], nextCursor: null } })
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
      expect(repo.learningRecordRepository.findGrammarStudyRecords).toHaveBeenCalledWith(USER.id, { from: "2026-10-10", to: "2026-10-10" })
    })

    it("読解・文法・単語帳の行を時刻の新しい順に並べ、時刻はユーザーのタイムゾーンの HH:mm、文法の行には今のカタログの題名を付ける", async () => {
      const repo = setup()
      repo.learningRecordRepository.findSubmittedAttempts.mockResolvedValue([
        buildSubmittedAttempt({ id: 301, studyDate: "2026-10-10", submittedAt: new Date("2026-10-10T12:10:00.000Z") }),
      ])
      repo.learningRecordRepository.findGrammarStudyRecords.mockResolvedValue([
        buildGrammarRecord({ activeSeconds: 120, isCorrect: false, createdAt: new Date("2026-10-10T11:40:00.000Z") }),
        buildGrammarRecord({ activeSeconds: 40, createdAt: new Date("2026-10-10T11:42:00.000Z") }),
        buildGrammarRecord({ activeSeconds: 30, isCorrect: null, kind: "complete", createdAt: new Date("2026-10-10T11:45:00.000Z") }),
        buildGrammarRecord({
          id: 9,
          activeSeconds: 500,
          correctCount: 2,
          exerciseCount: 3,
          isCorrect: null,
          kind: "test",
          sectionKey: "alpha.test",
          createdAt: new Date("2026-10-10T11:50:00.000Z"),
        }),
        buildGrammarRecord({ activeSeconds: 60, sectionKey: "beta.one", createdAt: new Date("2026-10-10T09:00:00.000Z") }),
      ])
      repo.learningRecordRepository.summarizeVocabularyByDate.mockResolvedValue([
        { cardCount: 6, lastReviewedAt: new Date("2026-10-10T10:03:00.000Z"), rememberedCount: 4, studyDate: "2026-10-10", studySeconds: 84 },
      ])

      const result = await getUserStudyHistory({ date: "2026-10-10", limit: 10, userId: USER.id }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          days: [
            {
              date: "2026-10-10",
              entries: [
                {
                  id: 301,
                  correctCount: 3,
                  elapsedSeconds: 312,
                  isOvertime: false,
                  kind: "reading",
                  passageId: 11,
                  questionCount: 4,
                  studyDate: "2026-10-10",
                  submittedAt: new Date("2026-10-10T12:10:00.000Z"),
                  submittedTime: "21:10",
                  title: "Synchronizing with Effects",
                  usedAssist: false,
                },
                {
                  id: 9,
                  correctCount: 2,
                  exerciseCount: 3,
                  isPassed: false,
                  kind: "grammar_test",
                  sectionKey: "alpha.test",
                  studyDate: "2026-10-10",
                  studySeconds: 500,
                  time: "20:50",
                  title: "章末テスト：alpha",
                },
                {
                  answerCount: 2,
                  correctAnswerCount: 1,
                  isCompleted: true,
                  kind: "grammar_section",
                  sectionKey: "alpha.one",
                  studyDate: "2026-10-10",
                  studySeconds: 190,
                  time: "20:45",
                  title: "alpha.one の名前",
                },
                { cardCount: 6, kind: "vocabulary", rememberedCount: 4, studyDate: "2026-10-10", studySeconds: 84, time: "19:03" },
                {
                  answerCount: 1,
                  correctAnswerCount: 1,
                  isCompleted: false,
                  kind: "grammar_section",
                  sectionKey: "beta.one",
                  studyDate: "2026-10-10",
                  studySeconds: 60,
                  time: "18:00",
                  title: null,
                },
              ],
              studySeconds: 312 + 190 + 500 + 84 + 60,
            },
          ],
          nextCursor: null,
        },
      })
    })
  })

  describe("異常系", () => {
    it("学習した日が無ければ 0 日で、活動を読まない", async () => {
      const repo = setup()

      const result = await getUserStudyHistory({ limit: 10, userId: USER.id }, repo)

      expect(result).toEqual({ ok: true, value: { days: [], nextCursor: null } })
      expect(repo.learningRecordRepository.findSubmittedAttempts).not.toHaveBeenCalled()
    })

    it("ユーザーが存在しなければ UNAUTHORIZED（401）で、学習した日を読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserStudyHistory({ limit: 10, userId: 999 }, repo)

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(401)
        expect(result.error.type).toBe("UNAUTHORIZED")
      }
      expect(repo.learningRecordRepository.findStudyDates).not.toHaveBeenCalled()
    })

    it("活動の読み込みが throw したら、そのまま伝える", async () => {
      const repo = setup()
      repo.learningRecordRepository.findGrammarStudyRecords.mockRejectedValue(new Error("db down"))

      await expect(getUserStudyHistory({ date: "2026-10-10", limit: 10, userId: USER.id }, repo)).rejects.toThrow("db down")
    })
  })
})

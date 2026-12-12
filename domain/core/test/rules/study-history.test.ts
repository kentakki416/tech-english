import { buildStudyHistoryDays } from "../../src/rules/study-history"
import type { GrammarStudyRecord, ReadingStudyRecord, VocabularyStudyDay } from "../../src/types/study-history"

type Attempt = ReadingStudyRecord & { id: number }

/**
 * 読解の提出 1 件（10-07 の 12:00 UTC に提出、300 秒）を作る
 */
const buildAttempt = (overrides: Partial<Attempt> = {}): Attempt => ({
  id: 1,
  elapsedSeconds: 300,
  studyDate: "2026-10-07",
  submittedAt: new Date("2026-10-07T12:00:00.000Z"),
  ...overrides,
})

/**
 * 文法の活動 1 件（節 alpha.one の 1 回目で正解した答え、30 秒）を作る
 */
const buildGrammarRecord = (overrides: Partial<GrammarStudyRecord> = {}): GrammarStudyRecord => ({
  id: 1,
  activeSeconds: 30,
  correctCount: null,
  exerciseCount: null,
  isCorrect: true,
  kind: "answer",
  sectionKey: "alpha.one",
  studyDate: "2026-10-07",
  createdAt: new Date("2026-10-07T10:00:00.000Z"),
  ...overrides,
})

/**
 * 1 日の単語帳（10-07 に 6 枚・覚えた 4・60 秒）を作る
 */
const buildVocabularyDay = (overrides: Partial<VocabularyStudyDay> = {}): VocabularyStudyDay => ({
  cardCount: 6,
  lastReviewedAt: new Date("2026-10-07T09:00:00.000Z"),
  rememberedCount: 4,
  studyDate: "2026-10-07",
  studySeconds: 60,
  ...overrides,
})

describe("buildStudyHistoryDays", () => {
  describe("正常系", () => {
    it("読解・文法・単語帳を学習した日ごとにまとめ、日は新しい順、日の中は時刻の新しい順に並べ、日の時間は行の時間の合計", () => {
      const days = buildStudyHistoryDays({
        attempts: [buildAttempt({ id: 2 }), buildAttempt({ id: 1, studyDate: "2026-10-05", submittedAt: new Date("2026-10-05T01:00:00.000Z") })],
        grammarRecords: [buildGrammarRecord({ studyDate: "2026-10-06", createdAt: new Date("2026-10-06T01:00:00.000Z") }), buildGrammarRecord()],
        vocabularyDays: [buildVocabularyDay()],
      })

      expect(days.map((day) => [day.date, day.studySeconds, day.entries.map((entry) => entry.kind)])).toEqual([
        ["2026-10-07", 300 + 30 + 60, ["reading", "grammar_section", "vocabulary"]],
        ["2026-10-06", 30, ["grammar_section"]],
        ["2026-10-05", 300, ["reading"]],
      ])
      expect(days[0].entries[0]).toEqual({ attempt: buildAttempt({ id: 2 }), kind: "reading" })
      expect(days[0].entries[2]).toEqual({ ...buildVocabularyDay(), kind: "vocabulary" })
    })

    it("同じ日の同じ節の答えと完了は 1 行にまとめ、答えの数・正解の数（解き直しも数える）・完了したか・時間の合計・最後の活動の時刻を求める", () => {
      const days = buildStudyHistoryDays({
        attempts: [],
        grammarRecords: [
          buildGrammarRecord({ activeSeconds: 100, isCorrect: false, createdAt: new Date("2026-10-07T10:00:00.000Z") }),
          buildGrammarRecord({ activeSeconds: 20, isCorrect: true, createdAt: new Date("2026-10-07T10:05:00.000Z") }),
          buildGrammarRecord({ activeSeconds: 15, isCorrect: null, kind: "complete", createdAt: new Date("2026-10-07T10:06:00.000Z") }),
          buildGrammarRecord({ activeSeconds: 40, sectionKey: "alpha.two", createdAt: new Date("2026-10-07T09:00:00.000Z") }),
        ],
        vocabularyDays: [],
      })

      expect(days).toEqual([
        {
          date: "2026-10-07",
          entries: [
            {
              answerCount: 2,
              correctAnswerCount: 1,
              isCompleted: true,
              kind: "grammar_section",
              lastActivityAt: new Date("2026-10-07T10:06:00.000Z"),
              sectionKey: "alpha.one",
              studyDate: "2026-10-07",
              studySeconds: 135,
            },
            {
              answerCount: 1,
              correctAnswerCount: 1,
              isCompleted: false,
              kind: "grammar_section",
              lastActivityAt: new Date("2026-10-07T09:00:00.000Z"),
              sectionKey: "alpha.two",
              studyDate: "2026-10-07",
              studySeconds: 40,
            },
          ],
          studySeconds: 175,
        },
      ])
    })

    it("完了だけの日（答えは前の日）は、答えの数 0 で完了した行にする", () => {
      const [day] = buildStudyHistoryDays({
        attempts: [],
        grammarRecords: [buildGrammarRecord({ isCorrect: null, kind: "complete" })],
        vocabularyDays: [],
      })

      expect(day.entries).toEqual([expect.objectContaining({ answerCount: 0, correctAnswerCount: 0, isCompleted: true, kind: "grammar_section" })])
    })

    it("章末テストは採点ごとに 1 行にし、合格の割合（7 割）ちょうどで合格、それより下は不合格（境界値）", () => {
      const [day] = buildStudyHistoryDays({
        attempts: [],
        grammarRecords: [
          buildGrammarRecord({ id: 11, correctCount: 6, exerciseCount: 9, isCorrect: null, kind: "test", sectionKey: "alpha.test", createdAt: new Date("2026-10-07T10:00:00.000Z") }),
          buildGrammarRecord({ id: 12, activeSeconds: 500, correctCount: 7, exerciseCount: 10, isCorrect: null, kind: "test", sectionKey: "alpha.test", createdAt: new Date("2026-10-07T11:00:00.000Z") }),
        ],
        vocabularyDays: [],
      })

      expect(day.entries).toEqual([
        {
          id: 12,
          correctCount: 7,
          exerciseCount: 10,
          isPassed: true,
          kind: "grammar_test",
          lastActivityAt: new Date("2026-10-07T11:00:00.000Z"),
          sectionKey: "alpha.test",
          studyDate: "2026-10-07",
          studySeconds: 500,
        },
        expect.objectContaining({ id: 11, correctCount: 6, isPassed: false, kind: "grammar_test" }),
      ])
    })

    it("同じ時刻の行は読解・文法・単語帳の順", () => {
      const at = new Date("2026-10-07T10:00:00.000Z")
      const [day] = buildStudyHistoryDays({
        attempts: [buildAttempt({ submittedAt: at })],
        grammarRecords: [buildGrammarRecord({ createdAt: at })],
        vocabularyDays: [buildVocabularyDay({ lastReviewedAt: at })],
      })

      expect(day.entries.map((entry) => entry.kind)).toEqual(["reading", "grammar_section", "vocabulary"])
    })
  })

  describe("異常系", () => {
    it("何も無ければ 0 日", () => {
      expect(buildStudyHistoryDays({ attempts: [], grammarRecords: [], vocabularyDays: [] })).toEqual([])
    })

    it("同じ節でも日が違えば別の行にする", () => {
      const days = buildStudyHistoryDays({
        attempts: [],
        grammarRecords: [buildGrammarRecord(), buildGrammarRecord({ studyDate: "2026-10-08", createdAt: new Date("2026-10-08T10:00:00.000Z") })],
        vocabularyDays: [],
      })

      expect(days.map((day) => [day.date, day.entries.length])).toEqual([["2026-10-08", 1], ["2026-10-07", 1]])
    })
  })
})

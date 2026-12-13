import {
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  createEmptyXpAward,
  mergeXpAwards,
  summarizeWeeklyXp,
} from "../../src/rules/xp"
import type { DailyXpActivityCounts } from "../../src/types/xp"

/**
 * date の日の、何もしていない XP の元の数を作る。overrides で数を変える
 */
const buildDailyCounts = (date: string, overrides: Partial<Omit<DailyXpActivityCounts, "date">> = {}): DailyXpActivityCounts => ({
  date,
  grammarSections: { completedCount: 0, firstCorrectCount: 0 },
  grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
  readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
  readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
  vocabularyReviewCount: 0,
  ...overrides,
})

const WEEKS = [
  { end: "2026-12-06", start: "2026-11-30" },
  { end: "2026-12-13", start: "2026-12-07" },
]

describe("calculateReadingAttemptXp", () => {
  describe("正常系", () => {
    it("初めての問題は 10 + 正解 1 問につき 5", () => {
      expect(calculateReadingAttemptXp({ correctCount: 3, isFirstSubmission: true })).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "reading_first_submission" },
          { amount: 15, count: 3, kind: "reading_correct_answers" },
        ],
        earned: 25,
      })
    })

    it("解いたことのある問題は 5 + 正解 1 問につき 2", () => {
      expect(calculateReadingAttemptXp({ correctCount: 4, isFirstSubmission: false })).toEqual({
        breakdown: [
          { amount: 5, count: 1, kind: "reading_repeat_submission" },
          { amount: 8, count: 4, kind: "reading_correct_answers" },
        ],
        earned: 13,
      })
    })

    it("正解が 1 問だけでも正解の内訳を出す（境界）", () => {
      expect(calculateReadingAttemptXp({ correctCount: 1, isFirstSubmission: true })).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "reading_first_submission" },
          { amount: 5, count: 1, kind: "reading_correct_answers" },
        ],
        earned: 15,
      })
    })
  })

  describe("異常系", () => {
    it("初めての問題で正解が 0 問なら正解の内訳を出さず、提出の分だけ", () => {
      expect(calculateReadingAttemptXp({ correctCount: 0, isFirstSubmission: true })).toEqual({
        breakdown: [{ amount: 10, count: 1, kind: "reading_first_submission" }],
        earned: 10,
      })
    })

    it("解き直しで正解が 0 問なら提出の分だけ", () => {
      expect(calculateReadingAttemptXp({ correctCount: 0, isFirstSubmission: false })).toEqual({
        breakdown: [{ amount: 5, count: 1, kind: "reading_repeat_submission" }],
        earned: 5,
      })
    })
  })
})

describe("calculateGrammarSectionXp", () => {
  describe("正常系", () => {
    it("節の完了の 5 に、1 回目の正解 1 問につき 2 を足す", () => {
      expect(calculateGrammarSectionXp({ firstCorrectCount: 2 })).toEqual({
        breakdown: [
          { amount: 5, count: 1, kind: "grammar_section_completed" },
          { amount: 4, count: 2, kind: "grammar_section_correct_answers" },
        ],
        earned: 9,
      })
    })
  })

  describe("異常系", () => {
    it("1 回目の正解が 0 問なら、正解の内訳を出さず完了の 5 だけ（境界値）", () => {
      expect(calculateGrammarSectionXp({ firstCorrectCount: 0 })).toEqual({
        breakdown: [{ amount: 5, count: 1, kind: "grammar_section_completed" }],
        earned: 5,
      })
    })
  })
})

describe("calculateGrammarTestSubmissionXp", () => {
  describe("正常系", () => {
    it("初めての採点は完了の 10 に、正解 1 問につき 2 を足す", () => {
      expect(calculateGrammarTestSubmissionXp({ correctCount: 7, isFirstSubmission: true, previousBestCorrectCount: null })).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "grammar_test_completed" },
          { amount: 14, count: 7, kind: "grammar_test_correct_answers" },
        ],
        earned: 24,
      })
    })

    it("2 回目は、前の最高点を上回った問題の数だけ 2 ずつ", () => {
      expect(calculateGrammarTestSubmissionXp({ correctCount: 8, isFirstSubmission: false, previousBestCorrectCount: 7 })).toEqual({
        breakdown: [{ amount: 2, count: 1, kind: "grammar_test_correct_answers" }],
        earned: 2,
      })
    })
  })

  describe("異常系", () => {
    it("初めての採点で正解が 0 問なら、完了の 10 だけ（境界値）", () => {
      expect(calculateGrammarTestSubmissionXp({ correctCount: 0, isFirstSubmission: true, previousBestCorrectCount: null })).toEqual({
        breakdown: [{ amount: 10, count: 1, kind: "grammar_test_completed" }],
        earned: 10,
      })
    })

    it.each([
      ["下回る", 5],
      ["同じ（境界値）", 7],
    ])("2 回目で前の最高点を %s なら XP 0", (_label, correctCount) => {
      expect(calculateGrammarTestSubmissionXp({ correctCount, isFirstSubmission: false, previousBestCorrectCount: 7 })).toEqual({ breakdown: [], earned: 0 })
    })
  })
})

describe("calculateVocabularyReviewXp", () => {
  describe("正常系", () => {
    it("単語帳の 1 枚は 1", () => {
      expect(calculateVocabularyReviewXp()).toEqual({ breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 })
    })
  })
})

describe("calculateUnitCompletionXp", () => {
  describe("正常系", () => {
    it("ユニットの完了は 20", () => {
      expect(calculateUnitCompletionXp()).toEqual({ breakdown: [{ amount: 20, count: 1, kind: "unit_completed" }], earned: 20 })
    })
  })
})

describe("createEmptyXpAward", () => {
  describe("正常系", () => {
    it("内訳が空で 0", () => {
      expect(createEmptyXpAward()).toEqual({ breakdown: [], earned: 0 })
    })
  })
})

describe("mergeXpAwards", () => {
  describe("正常系", () => {
    it("内訳を渡した順につなぎ、合計を足す", () => {
      const merged = mergeXpAwards([calculateReadingAttemptXp({ correctCount: 1, isFirstSubmission: false }), calculateUnitCompletionXp()])

      expect(merged).toEqual({
        breakdown: [
          { amount: 5, count: 1, kind: "reading_repeat_submission" },
          { amount: 2, count: 1, kind: "reading_correct_answers" },
          { amount: 20, count: 1, kind: "unit_completed" },
        ],
        earned: 27,
      })
    })
  })

  describe("異常系", () => {
    it("何も無ければ 0", () => {
      expect(mergeXpAwards([])).toEqual({ breakdown: [], earned: 0 })
    })

    it("空の報酬を混ぜても内訳と合計は変わらない", () => {
      expect(mergeXpAwards([createEmptyXpAward(), calculateVocabularyReviewXp()])).toEqual(calculateVocabularyReviewXp())
    })
  })
})

describe("calculateXpTotal", () => {
  describe("正常系", () => {
    it("初めて・解き直し・単語帳・ユニット・文法の節・章末テストの数に重みを掛けて足す", () => {
      expect(calculateXpTotal({
        completedUnitCount: 1,
        grammarSections: { completedCount: 3, firstCorrectCount: 4 },
        grammarTests: { completedCount: 2, gainedCorrectCount: 15 },
        readingFirstSubmissions: { correctCount: 7, submissionCount: 2 },
        readingRepeatSubmissions: { correctCount: 3, submissionCount: 1 },
        vocabularyReviewCount: 12,
      })).toBe(2 * 10 + 7 * 5 + 1 * 5 + 3 * 2 + 12 * 1 + 1 * 20 + 3 * 5 + 4 * 2 + 2 * 10 + 15 * 2)
    })

    it("1 回ずつの活動の XP を足したものと一致する", () => {
      const perActivity = mergeXpAwards([
        calculateReadingAttemptXp({ correctCount: 3, isFirstSubmission: true }),
        calculateReadingAttemptXp({ correctCount: 2, isFirstSubmission: false }),
        calculateVocabularyReviewXp(),
        calculateVocabularyReviewXp(),
        calculateUnitCompletionXp(),
        calculateGrammarSectionXp({ firstCorrectCount: 2 }),
        calculateGrammarSectionXp({ firstCorrectCount: 0 }),
        calculateGrammarTestSubmissionXp({ correctCount: 7, isFirstSubmission: true, previousBestCorrectCount: null }),
        calculateGrammarTestSubmissionXp({ correctCount: 8, isFirstSubmission: false, previousBestCorrectCount: 7 }),
        calculateGrammarTestSubmissionXp({ correctCount: 5, isFirstSubmission: false, previousBestCorrectCount: 8 }),
      ])

      expect(calculateXpTotal({
        completedUnitCount: 1,
        grammarSections: { completedCount: 2, firstCorrectCount: 2 },
        grammarTests: { completedCount: 1, gainedCorrectCount: 8 },
        readingFirstSubmissions: { correctCount: 3, submissionCount: 1 },
        readingRepeatSubmissions: { correctCount: 2, submissionCount: 1 },
        vocabularyReviewCount: 2,
      })).toBe(perActivity.earned)
    })
  })

  describe("異常系", () => {
    it("何もしていなければ 0", () => {
      expect(calculateXpTotal({
        completedUnitCount: 0,
        grammarSections: { completedCount: 0, firstCorrectCount: 0 },
        grammarTests: { completedCount: 0, gainedCorrectCount: 0 },
        readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
        readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
        vocabularyReviewCount: 0,
      })).toBe(0)
    })
  })
})

describe("summarizeWeeklyXp", () => {
  describe("正常系", () => {
    it("日ごとの活動の XP とユニットを終えた XP を、週ごとに足して週の順に返す", () => {
      const weeklyXp = summarizeWeeklyXp({
        activityCounts: [
          buildDailyCounts("2026-12-01", { readingFirstSubmissions: { correctCount: 2, submissionCount: 1 } }),
          buildDailyCounts("2026-12-03", { vocabularyReviewCount: 4 }),
          buildDailyCounts("2026-12-08", { grammarSections: { completedCount: 1, firstCorrectCount: 3 } }),
        ],
        unitCompletionDates: ["2026-12-08"],
        weeks: WEEKS,
      })

      expect(weeklyXp).toEqual([
        { end: "2026-12-06", start: "2026-11-30", xp: 10 + 2 * 5 + 4 },
        { end: "2026-12-13", start: "2026-12-07", xp: 5 + 3 * 2 + 20 },
      ])
    })
  })

  describe("境界値", () => {
    it("週の最初の月曜と最後の日曜の活動はその週に、範囲の外の日は数えない", () => {
      const weeklyXp = summarizeWeeklyXp({
        activityCounts: [
          buildDailyCounts("2026-11-29", { vocabularyReviewCount: 100 }),
          buildDailyCounts("2026-11-30", { vocabularyReviewCount: 1 }),
          buildDailyCounts("2026-12-06", { vocabularyReviewCount: 2 }),
          buildDailyCounts("2026-12-07", { vocabularyReviewCount: 3 }),
          buildDailyCounts("2026-12-13", { vocabularyReviewCount: 4 }),
          buildDailyCounts("2026-12-14", { vocabularyReviewCount: 100 }),
        ],
        unitCompletionDates: ["2026-11-29", "2026-12-14"],
        weeks: WEEKS,
      })

      expect(weeklyXp.map((week) => week.xp)).toEqual([1 + 2, 3 + 4])
    })
  })

  describe("異常系", () => {
    it("活動が無ければどの週も 0", () => {
      expect(summarizeWeeklyXp({ activityCounts: [], unitCompletionDates: [], weeks: WEEKS }).map((week) => week.xp)).toEqual([0, 0])
    })
  })
})

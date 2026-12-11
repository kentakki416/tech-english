import {
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  createEmptyXpAward,
  mergeXpAwards,
} from "../../src/rules/xp"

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

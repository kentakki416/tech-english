import { VOCABULARY_DAILY_NEW_WORD_LIMIT, VOCABULARY_MASTERED_STAGE, VOCABULARY_REVIEW_INTERVAL_DAYS } from "../../src/const/vocabulary"
import {
  calculateTodayNewVocabularyCount,
  filterVisibleStarterVocabulary,
  isVocabularyCardDue,
  isVocabularyGrade,
  normalizeVocabularyLemma,
  scheduleVocabularyReview,
} from "../../src/rules/vocabulary"
import type { StarterVocabularyCatalogEntry } from "../../src/types/vocabulary"

describe("scheduleVocabularyReview", () => {
  const TODAY = "2026-10-14"

  describe("正常系", () => {
    /**
     * 新しい単語（null）と段階 0〜3 の「覚えた」。3 日後 → 7 日後 → 30 日後 → 覚えた単語
     */
    it.each([
      [null, 1, "2026-10-17"],
      [0, 1, "2026-10-17"],
      [1, 2, "2026-10-21"],
      [2, 3, "2026-11-13"],
      [3, 4, null],
    ])("段階 %s で覚えたなら段階 %d・次は %s", (stageBefore, stage, dueDate) => {
      expect(scheduleVocabularyReview(stageBefore, "remembered", TODAY)).toEqual({ dueDate, stage })
    })

    it.each([null, 0, 1, 2, 3])("段階 %s でまだなら段階 0・翌日", (stageBefore) => {
      expect(scheduleVocabularyReview(stageBefore, "forgot", TODAY)).toEqual({ dueDate: "2026-10-15", stage: 0 })
    })

    it("年をまたいでも日付で数える", () => {
      expect(scheduleVocabularyReview(2, "remembered", "2026-12-15")).toEqual({ dueDate: "2027-01-14", stage: 3 })
    })
  })

  describe("異常系", () => {
    it("覚えた単語（段階 4）で覚えたなら段階 4 のまま", () => {
      expect(scheduleVocabularyReview(4, "remembered", TODAY)).toEqual({ dueDate: null, stage: 4 })
    })

    it("覚えた単語（段階 4）でまだなら段階 0 に戻る", () => {
      expect(scheduleVocabularyReview(4, "forgot", TODAY)).toEqual({ dueDate: "2026-10-15", stage: 0 })
    })
  })

  it("覚えた単語の段階は間隔の数と同じ（片方だけ変えていない）", () => {
    expect(VOCABULARY_MASTERED_STAGE).toBe(VOCABULARY_REVIEW_INTERVAL_DAYS.length)
  })
})

describe("normalizeVocabularyLemma", () => {
  it.each([
    ["Effect", "effect"],
    ["  opt out of ", "opt out of"],
    ["re-render", "re-render"],
  ])("%j は %j", (lemma, expected) => {
    expect(normalizeVocabularyLemma(lemma)).toBe(expected)
  })
})

describe("isVocabularyGrade", () => {
  it.each([
    ["remembered", true],
    ["forgot", true],
    ["skip", false],
    ["", false],
  ])("%j は %s", (value, expected) => {
    expect(isVocabularyGrade(value)).toBe(expected)
  })
})

describe("isVocabularyCardDue", () => {
  const TODAY = "2026-10-14"

  describe("正常系", () => {
    it.each([
      ["2026-10-13", true],
      ["2026-10-14", true],
      ["2026-10-15", false],
    ])("次に出す日が %s なら %s（今日が境界）", (dueDate, expected) => {
      expect(isVocabularyCardDue({ dueDate }, TODAY)).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("覚えた単語（次に出す日なし）は今日の分ではない", () => {
      expect(isVocabularyCardDue({ dueDate: null }, TODAY)).toBe(false)
    })
  })
})

describe("calculateTodayNewVocabularyCount", () => {
  describe("正常系", () => {
    it.each([
      ["今日まだ始めていない", 0, VOCABULARY_DAILY_NEW_WORD_LIMIT],
      ["上限まであと 1 語", VOCABULARY_DAILY_NEW_WORD_LIMIT - 1, 1],
      ["上限ちょうど", VOCABULARY_DAILY_NEW_WORD_LIMIT, 0],
    ])("まだ出ていない単語が上限より多く、%s（今日始めた %d 語）なら %d 語（境界値）", (_label, newStartedTodayCount, expected) => {
      expect(calculateTodayNewVocabularyCount({ newCount: 300, newStartedTodayCount })).toBe(expected)
    })

    it("まだ出ていない単語が上限の残りより少なければ、まだ出ていない単語の数", () => {
      expect(calculateTodayNewVocabularyCount({ newCount: 3, newStartedTodayCount: 5 })).toBe(3)
    })
  })

  describe("異常系", () => {
    it("今日始めた単語が上限を超えていても（上限は答えの保存では止めない）、0 より小さくならない", () => {
      expect(calculateTodayNewVocabularyCount({ newCount: 300, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT + 3 })).toBe(0)
    })

    it("まだ出ていない単語が無ければ 0", () => {
      expect(calculateTodayNewVocabularyCount({ newCount: 0, newStartedTodayCount: 0 })).toBe(0)
    })
  })
})

describe("filterVisibleStarterVocabulary", () => {
  /**
   * 見出し語と status だけを変えた最初の束の 1 語を作る
   */
  const buildEntry = (lemma: string, status: StarterVocabularyCatalogEntry["status"]): StarterVocabularyCatalogEntry => ({
    category: "action-verbs",
    citation: "自作",
    difficulty: 1,
    lemma,
    meaningJa: "確実にする",
    noteJa: null,
    partOfSpeech: "動詞",
    sentence: `Call \`${lemma}()\` first.`,
    sentenceJa: "先に呼んでください。",
    source: "docs",
    status,
    surface: lemma,
  })
  const ENTRIES = [buildEntry("ensure", "draft"), buildEntry("omit", "published"), buildEntry("revert", "draft"), buildEntry("specify", "published")]

  describe("正常系", () => {
    it("includeDrafts なら下書きも含めて、並びを変えずに全部返す", () => {
      expect(filterVisibleStarterVocabulary(ENTRIES, { includeDrafts: true })).toEqual(ENTRIES)
    })

    it("includeDrafts でなければ公開の語だけを、並びを変えずに返す", () => {
      expect(filterVisibleStarterVocabulary(ENTRIES, { includeDrafts: false }).map((entry) => entry.lemma)).toEqual(["omit", "specify"])
    })
  })

  describe("異常系", () => {
    it("公開の語が無ければ空", () => {
      expect(filterVisibleStarterVocabulary([buildEntry("ensure", "draft")], { includeDrafts: false })).toEqual([])
    })
  })
})

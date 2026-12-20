import { STUDY_WEEKDAYS } from "../../src/const/study-schedule"
import {
  buildWeeklyMissionTargets,
  calculateWeeklyMissionLevel,
  countRemainingGrammarItems,
  isWeeklyMissionCompleted,
  listWeeklyMissionItems,
} from "../../src/rules/weekly-mission"
import type { PathUnitDefinition } from "../../src/types/learning-path"
import type { StudySchedule } from "../../src/types/study-schedule"
import type { WeeklyMissionCounts } from "../../src/types/weekly-mission"

const EVERY_DAY = [...STUDY_WEEKDAYS]

/**
 * 既定の予定（毎日 10 分。週 70 分で段 2）
 */
const DEFAULT_SCHEDULE: StudySchedule = { dailyMinutes: 10, weekdays: EVERY_DAY }

const UNITS: PathUnitDefinition[] = [
  {
    chapterKey: "c1",
    description: "",
    key: "c1",
    tiles: [
      { key: "c1.basics", kind: "grammar_section", minutes: 9, sectionKey: "c1.basics", sectionKind: "read", title: "S1" },
      { chapterKey: "c1", key: "c1.test", kind: "grammar_test", minutes: 10, title: "T1" },
    ],
    title: "U1",
  },
  {
    chapterKey: "c2",
    description: "",
    key: "c2",
    tiles: [
      { key: "c2.basics", kind: "grammar_section", minutes: 9, sectionKey: "c2.basics", sectionKind: "read", title: "S2" },
      { chapterKey: "c2", key: "c2.test", kind: "grammar_test", minutes: 10, title: "T2" },
    ],
    title: "U2",
  },
]

const NO_KEYS: ReadonlySet<string> = new Set()

/**
 * 課題の種類ごとの数を作る
 */
const buildCounts = (reading: number, vocabulary: number, grammar: number): WeeklyMissionCounts => ({ grammar, reading, vocabulary })

describe("calculateWeeklyMissionLevel", () => {
  describe("正常系", () => {
    it.each([
      [{ dailyMinutes: 5, weekdays: ["sun"] }, 5, 1],
      [{ dailyMinutes: 10, weekdays: ["mon", "wed", "fri"] }, 30, 1],
      [{ dailyMinutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri"] }, 50, 1],
      [{ dailyMinutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat"] }, 60, 2],
      [DEFAULT_SCHEDULE, 70, 2],
      [{ dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] }, 90, 2],
      [{ dailyMinutes: 15, weekdays: EVERY_DAY }, 105, 3],
      [{ dailyMinutes: 30, weekdays: ["mon", "tue", "wed", "thu", "fri"] }, 150, 3],
      [{ dailyMinutes: 30, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat"] }, 180, 4],
    ] satisfies [StudySchedule, number, number][])("%j（週 %i 分）は段 %i", (schedule, _minutes, expected) => {
      expect(calculateWeeklyMissionLevel(schedule)).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("週 210 分（毎日 30 分）でも段は上限の 4 で止まる", () => {
      expect(calculateWeeklyMissionLevel({ dailyMinutes: 30, weekdays: EVERY_DAY })).toBe(4)
    })
  })
})

describe("countRemainingGrammarItems", () => {
  describe("正常系", () => {
    it("何も終えていなければ、全部の章の節と章末テストを数える", () => {
      expect(countRemainingGrammarItems({ completedProgressKeys: NO_KEYS, lockedChapterKeys: NO_KEYS, units: UNITS })).toBe(4)
    })

    it("終えた節と章末テスト（章末テストは {章のキー}.test のキー）を数えない", () => {
      const completedProgressKeys = new Set(["c1.basics", "c2.test"])
      expect(countRemainingGrammarItems({ completedProgressKeys, lockedChapterKeys: NO_KEYS, units: UNITS })).toBe(2)
    })

    it("鍵のかかる章の節と章末テストを数えない", () => {
      expect(countRemainingGrammarItems({ completedProgressKeys: NO_KEYS, lockedChapterKeys: new Set(["c2"]), units: UNITS })).toBe(2)
    })
  })

  describe("異常系", () => {
    it("全部終えていれば 0", () => {
      const completedProgressKeys = new Set(["c1.basics", "c1.test", "c2.basics", "c2.test"])
      expect(countRemainingGrammarItems({ completedProgressKeys, lockedChapterKeys: NO_KEYS, units: UNITS })).toBe(0)
    })
  })
})

describe("buildWeeklyMissionTargets", () => {
  describe("正常系", () => {
    it.each([
      [{ dailyMinutes: 10, weekdays: ["mon", "wed", "fri"] }, buildCounts(1, 10, 1)],
      [DEFAULT_SCHEDULE, buildCounts(2, 20, 2)],
      [{ dailyMinutes: 15, weekdays: EVERY_DAY }, buildCounts(3, 30, 3)],
      [{ dailyMinutes: 30, weekdays: EVERY_DAY }, buildCounts(4, 40, 4)],
    ] satisfies [StudySchedule, WeeklyMissionCounts][])("文法の残りが十分なら、%j の課題は %j", (schedule, expected) => {
      expect(buildWeeklyMissionTargets({ completedGrammarCount: 0, remainingGrammarCount: 40, schedule })).toEqual(expected)
    })

    it("文法の残りが段より少なければ、文法の課題は残りの数", () => {
      expect(buildWeeklyMissionTargets({ completedGrammarCount: 0, remainingGrammarCount: 1, schedule: DEFAULT_SCHEDULE }))
        .toEqual(buildCounts(2, 20, 1))
    })

    it("今週終えた分を残りに足す（週の最初の活動で最後の節を終えても、文法の課題は 1 つ）", () => {
      expect(buildWeeklyMissionTargets({ completedGrammarCount: 1, remainingGrammarCount: 0, schedule: DEFAULT_SCHEDULE }))
        .toEqual(buildCounts(2, 20, 1))
    })
  })

  describe("異常系", () => {
    it("文法の残りも今週終えた分も無ければ、文法の課題は 0（課題なし）", () => {
      expect(buildWeeklyMissionTargets({ completedGrammarCount: 0, remainingGrammarCount: 0, schedule: DEFAULT_SCHEDULE }))
        .toEqual(buildCounts(2, 20, 0))
    })
  })
})

describe("listWeeklyMissionItems", () => {
  describe("正常系", () => {
    it("読解・単語・文法の順に、進みを課題の数で止めて返す", () => {
      expect(listWeeklyMissionItems(buildCounts(2, 20, 2), buildCounts(3, 5, 2))).toEqual([
        { kind: "reading", progress: 2, target: 2 },
        { kind: "vocabulary", progress: 5, target: 20 },
        { kind: "grammar", progress: 2, target: 2 },
      ])
    })
  })

  describe("異常系", () => {
    it("課題の数が 0 の種類（文法の課題なし）は返さない", () => {
      expect(listWeeklyMissionItems(buildCounts(2, 20, 0), buildCounts(0, 0, 1))).toEqual([
        { kind: "reading", progress: 0, target: 2 },
        { kind: "vocabulary", progress: 0, target: 20 },
      ])
    })
  })
})

describe("isWeeklyMissionCompleted", () => {
  describe("正常系", () => {
    it.each([
      ["ちょうど届いた", buildCounts(2, 20, 2)],
      ["課題より多く数えた", buildCounts(3, 25, 2)],
    ])("%s なら達成", (_label, counts) => {
      expect(isWeeklyMissionCompleted(buildCounts(2, 20, 2), counts)).toBe(true)
    })

    it("文法の課題が 0 なら、文法を数えていなくても読解と単語で達成", () => {
      expect(isWeeklyMissionCompleted(buildCounts(2, 20, 0), buildCounts(2, 20, 0))).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each([
      ["読解", buildCounts(1, 20, 2)],
      ["単語", buildCounts(2, 19, 2)],
      ["文法", buildCounts(2, 20, 1)],
    ])("%s が 1 つ足りなければ未達成", (_label, counts) => {
      expect(isWeeklyMissionCompleted(buildCounts(2, 20, 2), counts)).toBe(false)
    })
  })
})

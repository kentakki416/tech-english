import type { GrammarActivity, GrammarCatalogTest, GrammarTestAnswerItem } from "@repo/domain"

import {
  attachGrammarTestExercises,
  convertActivityToTestSubmission,
  findBestGrammarTestSubmission,
  gradeGrammarTestAnswers,
} from "../../src/lib/grammar-test"
import type { GrammarTestSubmission } from "../../src/repository"
import { buildGrammarCatalogFixture } from "../fixture/grammar-catalog"

const ALPHA_ONE = buildGrammarCatalogFixture().parts[0].chapters[0].sections[0]

/**
 * 4 択（正解 0）・並べ替え・穴埋めの 3 問の章末テスト
 */
const TEST: GrammarCatalogTest = { ...buildGrammarCatalogFixture().parts[0].chapters[0].test, exercises: ALPHA_ONE.exercises }

const CHOICE = { answer: { choiceIndex: 1, type: "choice" as const }, exerciseKey: "alpha-choice" }
const REORDER = { answer: { tokens: ["This", "setting", "is", "ignored."], type: "reorder" as const }, exerciseKey: "alpha-reorder" }
const FILL = { answer: { text: "is called", type: "fill_blank" as const }, exerciseKey: "alpha-fill" }

/**
 * alpha の章末テスト（3 問）の採点の記録を、id と正答数を変えて作る
 */
const buildSubmission = (id: number, correctCount: number): GrammarTestSubmission => ({
  id,
  answerItems: [],
  clientActivityId: crypto.randomUUID(),
  correctCount,
  exerciseCount: 3,
  sectionKey: "alpha.test",
  studyDate: "2026-12-07",
  createdAt: new Date("2026-12-07T00:00:00.000Z"),
})

describe("gradeGrammarTestAnswers", () => {
  describe("正常系", () => {
    it("全問に正しい形で答えると details が空で、items は答えの順によらず中身の設問の順に採点した正誤を持つ", () => {
      expect(gradeGrammarTestAnswers(TEST, [FILL, CHOICE, REORDER])).toEqual({
        details: [],
        items: [
          { ...CHOICE, isCorrect: false },
          { ...REORDER, isCorrect: true },
          { ...FILL, isCorrect: true },
        ],
      })
    })
  })

  describe("異常系", () => {
    it.each([
      ["知らない設問は unknown_exercise", [CHOICE, REORDER, FILL, { ...FILL, exerciseKey: "nothing" }], [{ code: "unknown_exercise", path: ["answers", 3] }]],
      ["同じ設問が 2 つは duplicate_exercise", [CHOICE, REORDER, FILL, CHOICE], [{ code: "duplicate_exercise", path: ["answers", 3] }]],
      ["足りない設問は、足りない数だけ missing_exercise", [CHOICE], [{ code: "missing_exercise", path: ["answers"] }, { code: "missing_exercise", path: ["answers"] }]],
      ["形式が設問と違うと invalid_answer", [{ ...CHOICE, answer: FILL.answer }, REORDER, FILL], [{ code: "invalid_answer", path: ["answers", 0] }]],
      ["4 択の番号が 4 だと invalid_answer（境界値）", [{ ...CHOICE, answer: { choiceIndex: 4, type: "choice" as const } }, REORDER, FILL], [{ code: "invalid_answer", path: ["answers", 0] }]],
      ["並べ替えの語が設問の語でないと invalid_answer", [CHOICE, { ...REORDER, answer: { tokens: ["This", "is", "ignored."], type: "reorder" as const } }, FILL], [{ code: "invalid_answer", path: ["answers", 1] }]],
      ["穴埋めがならすと空だと invalid_answer", [CHOICE, REORDER, { ...FILL, answer: { text: "  ", type: "fill_blank" as const } }], [{ code: "invalid_answer", path: ["answers", 2] }]],
      [
        "複数の誤りをまとめて返す",
        [{ ...CHOICE, exerciseKey: "nothing" }, REORDER, REORDER],
        [
          { code: "unknown_exercise", path: ["answers", 0] },
          { code: "duplicate_exercise", path: ["answers", 2] },
          { code: "missing_exercise", path: ["answers"] },
          { code: "missing_exercise", path: ["answers"] },
        ],
      ],
    ])("%s", (_label, answers, expected) => {
      const { details } = gradeGrammarTestAnswers(TEST, answers)

      expect(details.map(({ code, path }) => ({ code, path }))).toEqual(expected)
    })
  })
})

describe("findBestGrammarTestSubmission", () => {
  describe("正常系", () => {
    it("正答数が一番多い採点を返し、同じ正答数なら先の採点", () => {
      expect(findBestGrammarTestSubmission([buildSubmission(1, 2), buildSubmission(2, 3), buildSubmission(3, 3), buildSubmission(4, 1)])?.id).toBe(2)
    })

    it("同じ正答数なら、問題の数が少ない（正答率が高い）採点を先の採点より選ぶ（教材の問題の数が変わったとき）", () => {
      expect(findBestGrammarTestSubmission([{ ...buildSubmission(1, 6), exerciseCount: 10 }, { ...buildSubmission(2, 6), exerciseCount: 8 }])?.id).toBe(2)
      expect(findBestGrammarTestSubmission([{ ...buildSubmission(1, 6), exerciseCount: 8 }, { ...buildSubmission(2, 6), exerciseCount: 10 }])?.id).toBe(1)
    })
  })

  describe("異常系", () => {
    it("採点が無ければ null", () => {
      expect(findBestGrammarTestSubmission([])).toBeNull()
    })
  })
})

describe("attachGrammarTestExercises", () => {
  describe("正常系", () => {
    it("答えに今の中身の設問を付けて中身の順に並べ、中身から消えた設問の答えを落とす", () => {
      const items: GrammarTestAnswerItem[] = [
        { ...FILL, isCorrect: true },
        { answer: { choiceIndex: 0, type: "choice" }, exerciseKey: "removed", isCorrect: true },
        { ...CHOICE, isCorrect: false },
      ]

      expect(attachGrammarTestExercises(TEST, items)).toEqual([
        { answer: CHOICE.answer, exercise: ALPHA_ONE.exercises[0], isCorrect: false },
        { answer: FILL.answer, exercise: ALPHA_ONE.exercises[2], isCorrect: true },
      ])
    })
  })
})

describe("convertActivityToTestSubmission", () => {
  const activity: GrammarActivity = {
    id: 7,
    activeSeconds: 300,
    answer: { items: [{ ...CHOICE, isCorrect: false }] },
    clientActivityId: "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d",
    correctCount: 0,
    exerciseCount: 3,
    exerciseKey: null,
    isCorrect: null,
    kind: "test",
    sectionKey: "alpha.test",
    studyDate: "2026-12-07",
    userId: 1,
    createdAt: new Date("2026-12-07T00:00:00.000Z"),
    updatedAt: new Date("2026-12-07T00:00:00.000Z"),
  }

  describe("正常系", () => {
    it("採点の行を、答えの items・正答数・問題の数を持つ形にする", () => {
      expect(convertActivityToTestSubmission(activity)).toEqual({
        id: 7,
        answerItems: [{ ...CHOICE, isCorrect: false }],
        clientActivityId: "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d",
        correctCount: 0,
        exerciseCount: 3,
        sectionKey: "alpha.test",
        studyDate: "2026-12-07",
        createdAt: new Date("2026-12-07T00:00:00.000Z"),
      })
    })
  })

  describe("異常系", () => {
    it.each([
      ["答えの行", { answer: CHOICE.answer, correctCount: null, exerciseCount: null, kind: "answer" as const }],
      ["正答数の無い採点の行", { correctCount: null }],
    ])("%s は throw する", (_label, overrides) => {
      expect(() => convertActivityToTestSubmission({ ...activity, ...overrides })).toThrow()
    })
  })
})

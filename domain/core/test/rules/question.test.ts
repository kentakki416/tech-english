import { QUESTION_CHOICE_COUNT, QUESTION_TYPES } from "../../src/const/question"
import { isQuestionType, shuffleQuestionChoices } from "../../src/rules/question"

const CHOICES = ["alpha", "bravo", "charlie", "delta"]

/**
 * CHOICES[i] の和訳（並べ替えた後も同じ位置の英文と組になっているかを確かめる）
 */
const CHOICES_JA = ["アルファ", "ブラボー", "チャーリー", "デルタ"]

/**
 * 正解の位置の偏りを数える設問の数（本文 1〜1000 の設問 0〜4）
 */
const PASSAGE_COUNT = 1000
const QUESTIONS_PER_PASSAGE = 5

/**
 * 本文 1〜PASSAGE_COUNT の設問 0〜(QUESTIONS_PER_PASSAGE - 1) を、正解が correctChoiceIndex の CHOICES として並べ替えた結果を返す
 */
const shuffleManyQuestions = (correctChoiceIndex: number) =>
  Array.from({ length: PASSAGE_COUNT }, (_, passageIndex) =>
    Array.from({ length: QUESTIONS_PER_PASSAGE }, (__, orderIndex) =>
      shuffleQuestionChoices({ choices: CHOICES, choicesJa: CHOICES_JA, correctChoiceIndex, orderIndex, passageId: passageIndex + 1 }),
    ),
  ).flat()

describe("isQuestionType", () => {
  describe("正常系", () => {
    it.each(QUESTION_TYPES)("%s は設問の種類の値である", (value) => {
      expect(isQuestionType(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["", "summary", "Detail", "main-idea"])("%j は設問の種類の値ではない", (value) => {
      expect(isQuestionType(value)).toBe(false)
    })
  })
})

describe("shuffleQuestionChoices", () => {
  describe("正常系", () => {
    it.each([
      { orderIndex: 0, passageId: 1 },
      { orderIndex: 1, passageId: 1 },
      { orderIndex: 4, passageId: 42 },
      { orderIndex: 2, passageId: 1999 },
    ])("選択肢の並べ替えで、正解の番号は元の正解の選択肢を指し、和訳は同じ位置の英文と組のまま（本文 $passageId・設問 $orderIndex）", ({ orderIndex, passageId }) => {
      CHOICES.forEach((correctChoice, correctChoiceIndex) => {
        const result = shuffleQuestionChoices({ choices: CHOICES, choicesJa: CHOICES_JA, correctChoiceIndex, orderIndex, passageId })

        expect([...result.choices].sort()).toEqual([...CHOICES].sort())
        expect(result.choices[result.correctChoiceIndex]).toBe(correctChoice)
        expect(result.choicesJa).toEqual(result.choices.map((choice) => CHOICES_JA[CHOICES.indexOf(choice)]))
      })
    })

    it("和訳が null なら null のまま並べ替える", () => {
      const result = shuffleQuestionChoices({ choices: CHOICES, choicesJa: null, correctChoiceIndex: 0, orderIndex: 0, passageId: 1 })

      expect(result.choicesJa).toBeNull()
      expect(result.choices[result.correctChoiceIndex]).toBe("alpha")
    })

    it("同じ本文と設問の番号なら、何度呼んでも同じ並び", () => {
      const question = { choices: CHOICES, choicesJa: CHOICES_JA, correctChoiceIndex: 2, orderIndex: 3, passageId: 7 }

      expect(shuffleQuestionChoices(question)).toEqual(shuffleQuestionChoices(question))
    })

    it("本文か設問の番号が違えば、別の並びになる", () => {
      const firstQuestion = shuffleQuestionChoices({ choices: CHOICES, choicesJa: null, correctChoiceIndex: 0, orderIndex: 0, passageId: 1 })
      const secondQuestion = shuffleQuestionChoices({ choices: CHOICES, choicesJa: null, correctChoiceIndex: 0, orderIndex: 1, passageId: 1 })
      const otherPassage = shuffleQuestionChoices({ choices: CHOICES, choicesJa: null, correctChoiceIndex: 0, orderIndex: 0, passageId: 2 })

      expect(secondQuestion.choices).not.toEqual(firstQuestion.choices)
      expect(otherPassage.choices).not.toEqual(firstQuestion.choices)
    })

    it.each([0, 1, 2, 3])("元の正解がどの位置（%i）でも、多くの設問で正解の位置が 4 つにほぼ均等（どれも 22.5〜27.5%）に散る", (correctChoiceIndex) => {
      const results = shuffleManyQuestions(correctChoiceIndex)
      const countsByPosition = Array.from({ length: QUESTION_CHOICE_COUNT }, (_, position) =>
        results.filter((result) => result.correctChoiceIndex === position).length,
      )

      for (const count of countsByPosition) {
        expect(count / results.length).toBeGreaterThanOrEqual(0.225)
        expect(count / results.length).toBeLessThanOrEqual(0.275)
      }
    })

    it("多くの設問で、4 つの選択肢の 24 通りの並びがすべて出る", () => {
      const orders = new Set(shuffleManyQuestions(0).map((result) => result.choices.join(",")))

      expect(orders.size).toBe(24)
    })

    it("引数の配列は変えない", () => {
      const choices = [...CHOICES]
      const choicesJa = [...CHOICES_JA]

      shuffleQuestionChoices({ choices, choicesJa, correctChoiceIndex: 1, orderIndex: 0, passageId: 1 })

      expect(choices).toEqual(CHOICES)
      expect(choicesJa).toEqual(CHOICES_JA)
    })
  })
})

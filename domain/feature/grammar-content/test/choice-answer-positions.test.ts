import type { GrammarCatalog } from "@repo/domain"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { countChoiceAnswerPositions, findChoiceAnswerSkewIssues, forTesting } from "../src/builder/choice-answer-positions"
import { summarizeGrammarCatalog } from "../src/builder/summarize-grammar-catalog"
import type { TestInput } from "../src/schema/chapter"
import type { SectionFrontmatterInput } from "../src/schema/section"

import { readSampleFiles, rewriteYaml } from "./helpers/content-files"

const { isChoiceAnswerSkewed } = forTesting

const SECTION_FILES = [
  "passive-voice/01-basics.md",
  "passive-voice/02-tenses-and-modals.md",
  "passive-voice/03-by-and-phrases.md",
  "passive-voice/04-practice.md",
]

const TEST = "passive-voice/test.yaml"

/**
 * 見本の教材からカタログを作る。作れなければ throw する
 */
const buildSampleCatalog = (files: Map<string, string>): GrammarCatalog => {
  const { catalog } = buildGrammarCatalog({ files })
  if (!catalog) throw new Error("catalog is null")
  return catalog
}

/**
 * 見本の章の 4 択（節の順、最後に章末テスト。見本は 13 問）の answer を、出てくる順の番号から pickAnswer で決めた値に書き換えたカタログを作る
 */
const buildSampleCatalogWithAnswers = (pickAnswer: (choiceIndex: number) => number): GrammarCatalog => {
  const choiceCounter = { next: 0 }
  const rewriteAnswers = <T extends { type: string }>(exercises: T[]): T[] =>
    exercises.map((exercise) => (exercise.type === "choice" ? { ...exercise, answer: pickAnswer(choiceCounter.next++) } : exercise))
  const sectionsRewritten = SECTION_FILES.reduce(
    (files, file) => rewriteYaml<SectionFrontmatterInput>(files, file, (section) => ({ ...section, exercises: rewriteAnswers(section.exercises) })),
    readSampleFiles(),
  )
  return buildSampleCatalog(rewriteYaml<TestInput>(sectionsRewritten, TEST, (test) => ({ ...test, exercises: rewriteAnswers(test.exercises) })))
}

describe("countChoiceAnswerPositions", () => {
  describe("正常系", () => {
    it("章の節と章末テストの 4 択の正解の位置ごとの数を、0〜3 の順に返す", () => {
      const [chapter] = buildSampleCatalog(readSampleFiles()).parts[0].chapters

      expect(countChoiceAnswerPositions(chapter)).toEqual([8, 5, 0, 0])
    })
  })
})

describe("summarizeGrammarCatalog", () => {
  describe("正常系", () => {
    it("章ごとの行に 4 択の正解の位置の分布が出る", () => {
      expect(summarizeGrammarCatalog(buildSampleCatalog(readSampleFiles())).split("\n")[0])
        .toBe("  passive-voice: 節 4、節の合計 38 分 + テスト 10 分、テスト 9 問、4 択の正解の位置 0:8・1:5・2:0・3:0")
    })
  })
})

describe("findChoiceAnswerSkewIssues", () => {
  describe("正常系", () => {
    it("正解の位置が散っていれば注意を出さない", () => {
      expect(findChoiceAnswerSkewIssues(buildSampleCatalogWithAnswers((choiceIndex) => choiceIndex % 4))).toEqual([])
    })

    it("1 つの位置が 40% 以下（13 問中 5 問）なら注意を出さない（境界値）", () => {
      const catalog = buildSampleCatalogWithAnswers((choiceIndex) => (choiceIndex < 5 ? 0 : (choiceIndex % 3) + 1))

      expect(findChoiceAnswerSkewIssues(catalog)).toEqual([])
    })
  })

  describe("異常系", () => {
    it("わざと 1 番目（answer: 0）に寄せた見本の章で注意が出る", () => {
      expect(findChoiceAnswerSkewIssues(buildSampleCatalogWithAnswers(() => 0))).toEqual([{
        code: "choice_answer_skewed",
        level: "warning",
        message: "4 択の正解が answer: 0 に寄っている（13 問中 13 問、100%）。どの位置も 40% までになるように選択肢を並べ替えて、answer を直す",
        where: "passive-voice",
      }])
    })

    it("1 つの位置が 40% を超える（13 問中 6 問）と注意が出る（境界値）", () => {
      const catalog = buildSampleCatalogWithAnswers((choiceIndex) => (choiceIndex < 6 ? 0 : (choiceIndex % 3) + 1))

      expect(findChoiceAnswerSkewIssues(catalog)).toEqual([
        expect.objectContaining({ code: "choice_answer_skewed", level: "warning", message: expect.stringContaining("（13 問中 6 問、46%）") }),
      ])
    })
  })
})

describe("isChoiceAnswerSkewed", () => {
  describe("正常系", () => {
    it("1 つの位置が 40% ちょうど（10 問中 4 問）なら偏りとしない（境界値）", () => {
      expect(isChoiceAnswerSkewed([4, 2, 2, 2])).toBe(false)
    })

    it("4 択が 2 問以下の章は、同じ位置に寄っていても偏りとしない", () => {
      expect(isChoiceAnswerSkewed([2, 0, 0, 0])).toBe(false)
    })
  })

  describe("異常系", () => {
    it("4 択が 3 問で 1 つの位置に 2 問寄れば偏り（境界値）", () => {
      expect(isChoiceAnswerSkewed([2, 1, 0, 0])).toBe(true)
    })
  })
})

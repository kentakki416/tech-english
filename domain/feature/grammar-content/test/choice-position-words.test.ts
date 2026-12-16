import type { GrammarCatalog } from "@repo/domain"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { findChoicePositionWordIssues, forTesting } from "../src/builder/choice-position-words"
import type { TestInput } from "../src/schema/chapter"
import type { ExerciseInput } from "../src/schema/exercise"
import type { SectionFrontmatterInput } from "../src/schema/section"

import { readSampleFiles, rewriteYaml } from "./helpers/content-files"

const { findChoicePositionWords } = forTesting

const SECTION_FILES = [
  "passive-voice/01-basics.md",
  "passive-voice/02-tenses-and-modals.md",
  "passive-voice/03-by-and-phrases.md",
  "passive-voice/04-practice.md",
]

const TEST = "passive-voice/test.yaml"

type ExerciseTexts = Pick<ExerciseInput, "explanation_ja" | "hint_ja" | "mistake_ja">

/**
 * 位置の言葉を使わず、選択肢を「」で引いた解説とよくある間違い。見本の 4 択の解説は「2 つめは」のように位置で選択肢を指しているので、テストでは先にこれにそろえる
 */
const QUOTED_TEXTS: ExerciseTexts = {
  explanation_ja: "「was deprecated」は過去の受け身。「deprecated」だけだと、エンドポイントが何かを非推奨にした能動態に読める。",
  mistake_ja: "日本語の「非推奨になった」につられて「deprecated」を選びやすい。",
}

/**
 * 見本の章の 4 択の解説とよくある間違いを QUOTED_TEXTS にそろえ、textsByKey にある設問（形式を問わない）だけその文に書き換えたカタログを作る。作れなければ throw する
 */
const buildSampleCatalogWithTexts = (textsByKey: Record<string, Partial<ExerciseTexts>>): GrammarCatalog => {
  /**
   * 設問の並びの 4 択の解説とよくある間違いを QUOTED_TEXTS にし、textsByKey にある設問はその文で上書きした並びを返す
   */
  const rewriteTexts = <T extends ExerciseTexts & { key: string, type: string }>(exercises: T[]): T[] =>
    exercises.map((exercise) => ({ ...exercise, ...(exercise.type === "choice" ? QUOTED_TEXTS : {}), ...textsByKey[exercise.key] }))
  const sectionsRewritten = SECTION_FILES.reduce(
    (files, file) => rewriteYaml<SectionFrontmatterInput>(files, file, (section) => ({ ...section, exercises: rewriteTexts(section.exercises) })),
    readSampleFiles(),
  )
  const { catalog } = buildGrammarCatalog({
    files: rewriteYaml<TestInput>(sectionsRewritten, TEST, (test) => ({ ...test, exercises: rewriteTexts(test.exercises) })),
  })
  if (!catalog) throw new Error("catalog is null")
  return catalog
}

describe("findChoicePositionWordIssues", () => {
  describe("正常系", () => {
    it("選択肢を「」で引いた解説なら注意を出さない", () => {
      expect(findChoicePositionWordIssues(buildSampleCatalogWithTexts({}))).toEqual([])
    })

    it.each([
      "2 つめの空所は「were revoked」。",
      "1 つめの文の a new token を、2 つめの文で the token と指している。",
      "and の後ろに 2 つめの手順を書く。",
      "2 番目の引数は省いてよい。",
    ])("後ろが空所・文・手順・引数の番号は注意を出さない: %s", (explanation) => {
      expect(findChoicePositionWordIssues(buildSampleCatalogWithTexts({ "endpoint-was-deprecated": { explanation_ja: explanation } }))).toEqual([])
    })

    it("4 択でない設問（並べ替え）の解説の「2 つめは」は見ない", () => {
      const catalog = buildSampleCatalogWithTexts({ "setting-ignored": { explanation_ja: "2 つめは語順が違う。" } })

      expect(findChoicePositionWordIssues(catalog)).toEqual([])
    })
  })

  describe("異常系", () => {
    it("わざと「2 つめは」と書いた見本の 4 択で注意が出る", () => {
      const catalog = buildSampleCatalogWithTexts({ "endpoint-was-deprecated": { explanation_ja: "2 つめは過去の受け身。" } })

      expect(findChoicePositionWordIssues(catalog)).toEqual([{
        code: "choice_position_word",
        level: "warning",
        message: "explanation_ja が選択肢を位置で指している（「2 つめ」）。画面は選択肢を並べ替えて出すので、選択肢の文（またはその一部）を「」で引いて指す",
        where: "passive-voice.test#endpoint-was-deprecated",
      }])
    })

    it("節の 4 択で解説とよくある間違いの両方にあれば、欄ごとに注意が出て、場所は節のキーと設問のキー", () => {
      const catalog = buildSampleCatalogWithTexts({ "error-thrown": { explanation_ja: "3 つめと 4 つめは能動態。", mistake_ja: "最初の選択肢を選びやすい。" } })

      expect(findChoicePositionWordIssues(catalog)).toEqual([
        expect.objectContaining({ message: expect.stringMatching(/^explanation_ja が選択肢を位置で指している（「3 つめ」「4 つめ」）。/), where: "passive-voice.basics#error-thrown" }),
        expect.objectContaining({ message: expect.stringMatching(/^mistake_ja が選択肢を位置で指している（「最初の選択肢」）。/), where: "passive-voice.basics#error-thrown" }),
      ])
    })

    it("節の 4 択のヒントにあっても注意が出る", () => {
      const catalog = buildSampleCatalogWithTexts({ "error-thrown": { hint_ja: "最後の選択肢の形を本文の表と比べる。" } })

      expect(findChoicePositionWordIssues(catalog)).toEqual([
        expect.objectContaining({ message: expect.stringMatching(/^hint_ja が選択肢を位置で指している（「最後の選択肢」）。/), where: "passive-voice.basics#error-thrown" }),
      ])
    })
  })
})

describe("findChoicePositionWords", () => {
  describe("正常系", () => {
    it("位置の言葉の無い文なら空", () => {
      expect(findChoicePositionWords(QUOTED_TEXTS.explanation_ja)).toEqual([])
    })

    it("「選択肢 4 つ」のような数の言い方は位置の言葉としない", () => {
      expect(findChoicePositionWords("選択肢 4 つのうち、受動態は「was deprecated」だけ。選択肢2個は能動態。")).toEqual([])
    })

    it("同じ言葉は 1 つにまとめ、出てくる順に返す", () => {
      expect(findChoicePositionWords("3 つめは過去。2 つめは能動態。3 つめを選ぶ人が多い。")).toEqual(["3 つめ", "2 つめ"])
    })
  })

  describe("異常系", () => {
    it.each([
      ["2つ目は能動態。", "2つ目"],
      ["２つめは能動態。", "２つめ"],
      ["一つ目は能動態。", "一つ目"],
      ["3 番目は能動態。", "3 番目"],
      ["2 つめの選択肢は能動態。", "2 つめ"],
      ["選択肢 A は能動態。", "選択肢 A"],
      ["選択肢Bは能動態。", "選択肢B"],
      ["最後の選択肢は能動態。", "最後の選択肢"],
    ])("選択肢を位置で指す言葉を見つける: %s", (text, word) => {
      expect(findChoicePositionWords(text)).toEqual([word])
    })
  })
})

import { stringify } from "yaml"

import { buildStarterVocabularyCatalog, summarizeStarterVocabularyCatalog } from "../src/builder/build-starter-vocabulary-catalog"
import type { ContentIssueCode } from "../src/builder/content-issue"

type EntryValues = Record<string, unknown>

const ENSURE: EntryValues = {
  citation: "自作",
  difficulty: 1,
  lemma: "ensure",
  meaning_ja: "確実にする、必ず〜となるようにする",
  note_ja: null,
  part_of_speech: "動詞",
  sentence: "Ensure that the port is not used by another process.",
  sentence_ja: "そのポートがほかのプロセスに使われていないことを確かめてください。",
  source: "docs",
  surface: "Ensure",
}

const DEPRECATE: EntryValues = {
  citation: "自作",
  difficulty: 2,
  lemma: "deprecate",
  meaning_ja: "非推奨にする",
  note_ja: "一般の英語では「強く反対する」。",
  part_of_speech: "動詞",
  sentence: "The `connect()` method is deprecated and will be removed in the next major version.",
  sentence_ja: "`connect()` メソッドは非推奨で、次のメジャーバージョンで消えます。",
  source: "changelog",
  surface: "deprecated",
}

/**
 * 分野のファイルの YAML を作る。category と status は渡した値、題名と説明は決まった値にする
 */
const buildFile = (category: string, entries: EntryValues[], status = "draft"): string =>
  stringify({ category, description_ja: "説明", entries, status, title_ja: "分野の名前" })

/**
 * 検査の結果の、エラーか注意のコードと場所の一覧を返す
 */
const listIssues = (files: Record<string, string>, level: "error" | "warning"): { code: ContentIssueCode; where: string }[] =>
  buildStarterVocabularyCatalog({ files: new Map(Object.entries(files)) })
    .issues.filter((issue) => issue.level === level)
    .map(({ code, where }) => ({ code, where }))

describe("buildStarterVocabularyCatalog", () => {
  describe("正常系", () => {
    it("語をカタログの形にし、難しさの低い順・同じ難しさの中は分野を 1 語ずつ回す順に並べる", () => {
      const omit = { ...ENSURE, lemma: "omit", sentence: "You can omit the trailing slash.", surface: "omit" }
      const { catalog, issues } = buildStarterVocabularyCatalog({
        files: new Map([
          ["02-shifted-meanings.yaml", buildFile("shifted-meanings", [DEPRECATE], "published")],
          ["01-action-verbs.yaml", buildFile("action-verbs", [ENSURE, omit])],
        ]),
      })

      expect(issues).toEqual([])
      expect(catalog?.entries.map((entry) => entry.lemma)).toEqual(["ensure", "omit", "deprecate"])
      expect(catalog?.entries[2]).toEqual({
        category: "shifted-meanings",
        citation: "自作",
        difficulty: 2,
        lemma: "deprecate",
        meaningJa: "非推奨にする",
        noteJa: "一般の英語では「強く反対する」。",
        partOfSpeech: "動詞",
        sentence: "The `connect()` method is deprecated and will be removed in the next major version.",
        sentenceJa: "`connect()` メソッドは非推奨で、次のメジャーバージョンで消えます。",
        source: "changelog",
        status: "published",
        surface: "deprecated",
      })
    })

    it("語数を公開・下書きと難しさごとに数える", () => {
      const { catalog } = buildStarterVocabularyCatalog({
        files: new Map([
          ["01-action-verbs.yaml", buildFile("action-verbs", [ENSURE])],
          ["02-shifted-meanings.yaml", buildFile("shifted-meanings", [DEPRECATE], "published")],
        ]),
      })

      expect(catalog && summarizeStarterVocabularyCatalog(catalog)).toBe("最初の束: 2 語（公開 1・下書き 1）。難しさ 1: 1 / 2: 1 / 3: 0")
    })

    it("長い意味・長い例文・空白と記号を除くと同じ見出し語は注意にとどめ、カタログは作る", () => {
      const setUp = { ...ENSURE, lemma: "set up", sentence: "Set up the database before you run the tests.", surface: "Set up" }
      const setup = {
        ...ENSURE,
        lemma: "setup",
        meaning_ja: "準備、初期設定（環境を使える状態にするまでの一連の作業のこと）",
        sentence: `The setup takes a few minutes${", and it downloads every dependency".repeat(4)}.`,
        surface: "setup",
      }
      const files = { "01-action-verbs.yaml": buildFile("action-verbs", [setUp, setup]) }

      expect(listIssues(files, "warning")).toEqual([
        { code: "meaning_too_long", where: "01-action-verbs.yaml#setup" },
        { code: "sentence_too_long", where: "01-action-verbs.yaml#setup" },
        { code: "lemma_similar", where: "01-action-verbs.yaml#setup" },
      ])
      expect(buildStarterVocabularyCatalog({ files: new Map(Object.entries(files)) }).catalog?.entries).toHaveLength(2)
    })
  })

  describe("異常系", () => {
    it.each<[string, EntryValues, string]>([
      ["見出し語が大文字を含む", { lemma: "Ensure" }, "lemma"],
      ["見出し語に連続した空白がある", { lemma: "set  up" }, "lemma"],
      ["意味が空", { meaning_ja: "" }, "meaning_ja"],
      ["意味に日本語が無い", { meaning_ja: "make sure" }, "meaning_ja"],
      ["一覧に無い品詞", { part_of_speech: "代名詞" }, "part_of_speech"],
      ["一覧に無い出どころ", { source: "blog" }, "source"],
      ["範囲の外の難しさ", { difficulty: 4 }, "difficulty"],
      ["出典が空", { citation: "" }, "citation"],
      ["例文に日本語が入っている", { sentence: "Ensure that the port is not used（使われていない）." }, "sentence"],
      ["例文が文の終わりの記号で終わらない", { sentence: "Ensure that the port is not used" }, "sentence"],
      ["例文のバッククォートが閉じていない", { sentence: "Ensure that `port is free." }, "sentence"],
      ["知らない項目がある", { meaning_en: "make sure" }, "Unrecognized key"],
    ])("%s は schema_invalid", (_, override, path) => {
      const { catalog, issues } = buildStarterVocabularyCatalog({
        files: new Map([["01-action-verbs.yaml", buildFile("action-verbs", [{ ...ENSURE, ...override }])]]),
      })

      expect(catalog).toBeNull()
      expect(issues.length).toBeGreaterThan(0)
      expect(issues.every((issue) => issue.code === "schema_invalid" && issue.where === "01-action-verbs.yaml#0")).toBe(true)
      expect(issues.some((issue) => issue.message.startsWith(path))).toBe(true)
    })

    it("表記が例文に語として無い・最初の出現がインラインコードの中・補足の要る分野で補足が無い語はエラー", () => {
      const files = {
        "01-shifted-meanings.yaml": buildFile("shifted-meanings", [
          { ...DEPRECATE, lemma: "omit", sentence: "You can leave out the trailing slash.", surface: "omitted" },
          { ...DEPRECATE, lemma: "connect", sentence: "Call `connect()` to connect to the server.", surface: "connect" },
          { ...DEPRECATE, note_ja: null },
        ]),
      }

      expect(listIssues(files, "error")).toEqual([
        { code: "surface_not_found", where: "01-shifted-meanings.yaml#omit" },
        { code: "surface_in_code", where: "01-shifted-meanings.yaml#connect" },
        { code: "note_missing", where: "01-shifted-meanings.yaml#deprecate" },
      ])
    })

    it("見出し語と例文（大文字小文字・空白をならす）の重複は、ファイルをまたいでもエラー", () => {
      const files = {
        "01-action-verbs.yaml": buildFile("action-verbs", [ENSURE]),
        "02-idioms.yaml": buildFile("idioms", [
          { ...ENSURE, sentence: "Ensure the trailing slash is removed." },
          { ...ENSURE, lemma: "make sure", sentence: "ensure  that the port is not used by another process.", surface: "ensure" },
        ]),
      }

      expect(listIssues(files, "error")).toEqual([
        { code: "lemma_duplicated", where: "02-idioms.yaml#ensure" },
        { code: "sentence_duplicated", where: "02-idioms.yaml#make sure" },
      ])
    })

    it("ファイル名の形が違う・YAML として読めない・分野のキーがファイル名と違う・語が無いファイルはエラー", () => {
      const files = {
        "01-action-verbs.yaml": buildFile("state-adjectives", [ENSURE]),
        "02-idioms.yaml": "category: idioms\nentries: [",
        "03-logic.yaml": buildFile("logic", []),
        "action-verbs.yaml": buildFile("action-verbs", [ENSURE]),
      }

      expect(listIssues(files, "error")).toEqual([
        { code: "category_mismatch", where: "01-action-verbs.yaml" },
        { code: "yaml_invalid", where: "02-idioms.yaml" },
        { code: "schema_invalid", where: "03-logic.yaml" },
        { code: "file_name_invalid", where: "action-verbs.yaml" },
      ])
    })
  })
})

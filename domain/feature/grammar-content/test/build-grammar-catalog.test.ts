import { buildGrammarCatalog, findGrammarIllustrationIssues } from "../src/builder/build-grammar-catalog"
import { formatContentIssue } from "../src/builder/content-issue"
import type { BookInput, TestInput } from "../src/schema/chapter"
import type { ExerciseInput } from "../src/schema/exercise"
import type { FigureInput } from "../src/schema/figure"
import type { SectionFrontmatterInput } from "../src/schema/section"

import { readSampleFiles, replaceInFile, rewriteYaml } from "./helpers/content-files"

const BASICS = "passive-voice/01-basics.md"

const PRACTICE = "passive-voice/04-practice.md"

const CHAPTER = "passive-voice/_chapter.yaml"

/**
 * 見本の 1 つめの節（BASICS）にある 4 択の、文（空所 1 つ）と選択肢の YAML の 2 行
 */
const ONE_BLANK_CHOICE = "sentence: \"If the file cannot be found, an error ____.\"\n    choices: [\"throws\", \"is thrown\", \"is throwing\", \"has thrown\"]"

/**
 * ONE_BLANK_CHOICE の文を空所 2 つにし、選択肢を choices に書き換えた YAML の 2 行を作る
 */
const buildTwoBlankChoice = (choices: readonly string[]): string =>
  `sentence: "If the file ____ found, an error ____."\n    choices: ${JSON.stringify(choices)}`

const TEST = "passive-voice/test.yaml"

const SECTION_FILES = [
  BASICS,
  "passive-voice/02-tenses-and-modals.md",
  "passive-voice/03-by-and-phrases.md",
  PRACTICE,
]

const ILLUSTRATION: FigureInput = {
  id: "lumi-reading",
  alt: "本を読むルミ",
  height: 240,
  kind: "illustration",
  src: "/grammar/illustrations/lumi-reading.svg",
  width: 320,
}

/**
 * key の選択の設問（受け身の is called を選ぶもの）の入力を作る
 */
const buildChoiceExercise = (key: string): ExerciseInput => ({
  answer: 0,
  choices: ["is called", "calls", "called", "calling"],
  explanation_ja: "handler は呼ばれる側なので is called。",
  key,
  mistake_ja: "handler が呼ぶ側だと考えて calls を選びやすい。",
  prompt_ja: "空所に入る最も適切なものを選んでください。",
  sentence: "The handler ____ on every change.",
  source: "docs",
  type: "choice",
})

/**
 * 設問の並びのうち、穴埋めを同じ key の選択の設問に置き換える
 */
const replaceFillBlankWithChoice = (exercises: ExerciseInput[]): ExerciseInput[] =>
  exercises.map((exercise) => (exercise.type === "fill_blank" ? buildChoiceExercise(exercise.key) : exercise))

/**
 * 教材のファイルからカタログを作り、エラー（level が error）のコードを並べる
 */
const findErrorCodes = (files: Map<string, string>): string[] =>
  buildGrammarCatalog({ files }).issues
    .filter((issue) => issue.level === "error")
    .map((issue) => issue.code)

/**
 * 見本の 1 つめの節（BASICS）の frontmatter に挿絵（ILLUSTRATION）を足し、本文の図の後ろに挿絵の参照を足した教材のファイルを返す
 */
const addIllustration = (files: Map<string, string>): Map<string, string> =>
  replaceInFile(
    rewriteYaml<SectionFrontmatterInput>(files, BASICS, (section) => ({ ...section, figures: [...section.figures, ILLUSTRATION] })),
    BASICS,
    "::figure{#passive-structure}",
    "::figure{#passive-structure}\n\n::figure{#lumi-reading}",
  )

describe("buildGrammarCatalog", () => {
  describe("正常系", () => {
    it("見本の章はエラーなしでカタログになる", () => {
      const { catalog, issues } = buildGrammarCatalog({ files: readSampleFiles() })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      const chapter = catalog?.parts[0].chapters[0]
      expect(catalog?.parts[0]).toMatchObject({ key: "basics", level: "basic" })
      expect(chapter).toMatchObject({ key: "passive-voice", number: 1, requiredPlan: "free", status: "draft" })
      expect(chapter?.sections.map((section) => [section.number, section.name, section.kind])).toEqual([
        [1, "basics", "read"],
        [2, "tenses-and-modals", "read"],
        [3, "by-and-phrases", "read"],
        [4, "practice", "practice"],
      ])
      expect(chapter?.test).toMatchObject({ chapterKey: "passive-voice", key: "passive-voice.test" })
      expect(chapter?.test.exercises).toHaveLength(9)
    })

    it("本文の ::example と ::figure の所に、frontmatter の例文と図が入る", () => {
      const { catalog } = buildGrammarCatalog({ files: readSampleFiles() })
      const blocks = catalog?.parts[0].chapters[0].sections[0].blocks ?? []

      expect(blocks.find((block) => block.type === "example")).toEqual({
        example: {
          id: "callback-called",
          code: null,
          contextJa: "コールバックの説明",
          en: "This callback [[is called]] after each render.",
          enSegments: [
            { highlight: false, text: "This callback " },
            { highlight: true, text: "is called" },
            { highlight: false, text: " after each render." },
          ],
          ja: "このコールバックは、毎回の描画の後に呼ばれる。",
          source: "api_reference",
        },
        type: "example",
      })
      expect(blocks.find((block) => block.type === "figure")).toMatchObject({ figure: { id: "passive-structure", kind: "sentence_diagram" }, type: "figure" })
    })

    it("例文の code に英文がそのまま入っていなければ注意になり、カタログは作られる", () => {
      const files = replaceInFile(readSampleFiles(), BASICS, "// Cached tokens are cleared", "// Cached tokens are removed")

      const { catalog, issues } = buildGrammarCatalog({ files })

      expect(issues).toEqual([expect.objectContaining({ code: "code_without_sentence", level: "warning", where: `${BASICS}#tokens-cleared` })])
      expect(catalog).not.toBeNull()
    })

    it("設問に hint_ja を足しても通り、カタログの hintJa に入る", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), BASICS, (section) => ({
        ...section,
        exercises: section.exercises.map((exercise, index) => (index === 0 ? { ...exercise, hint_ja: "本文の「形」の表を見る" } : exercise)),
      }))

      const { catalog, issues } = buildGrammarCatalog({ files })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      const exercises = catalog?.parts[0].chapters[0].sections[0].exercises
      expect(exercises?.[0].hintJa).toBe("本文の「形」の表を見る")
      expect(exercises?.[1].hintJa).toBeNull()
    })

    it("挿絵の参照がある教材でも、挿絵のファイルを読まずにカタログを作る（挿絵は findGrammarIllustrationIssues が見る）", () => {
      const { catalog, issues } = buildGrammarCatalog({ files: addIllustration(readSampleFiles()) })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      expect(catalog?.parts[0].chapters[0].sections[0].figures).toContainEqual({ ...ILLUSTRATION, captionJa: null })
    })

    it("穴埋めの候補が答えの入力の上限（200 文字）なら通る（境界値）", () => {
      const files = replaceInFile(readSampleFiles(), BASICS, "accepted: [\"is called\", \"gets called\"]", `accepted: ["is called", "${"a".repeat(200)}"]`)

      expect(findErrorCodes(files)).toEqual([])
    })

    it("空所が 1 つの 4 択は、/ を含む選択肢（and/or）も区切らずに通る", () => {
      const files = replaceInFile(readSampleFiles(), BASICS, ONE_BLANK_CHOICE, ONE_BLANK_CHOICE.replace("\"has thrown\"", "\"throws and/or is thrown\""))

      expect(findErrorCodes(files)).toEqual([])
    })

    it("空所が 2 つの 4 択で、どの選択肢も / で区切った語が 2 つなら通る", () => {
      const files = replaceInFile(readSampleFiles(), BASICS, ONE_BLANK_CHOICE, buildTwoBlankChoice(["cannot be / throws", "cannot be / is thrown", "can be / is thrown", "cannot be / has thrown"]))

      expect(findErrorCodes(files)).toEqual([])
    })

    it("解く節の確認問題が 4 問なら通る（境界値）", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), PRACTICE, (section) => ({ ...section, exercises: section.exercises.slice(1) }))

      expect(findErrorCodes(files)).toEqual([])
    })
  })

  describe("異常系", () => {
    it.each([
      ["frontmatter が無い", BASICS, "---\nkey: passive-voice.basics", "key: passive-voice.basics", "frontmatter_missing"],
      ["frontmatter が YAML として読めない", BASICS, "kind: read\n", "kind: [read\n", "yaml_invalid"],
      ["4 択の正解の番号が範囲外", BASICS, "    answer: 1\n", "    answer: 4\n", "schema_invalid"],
      ["設問の type が一覧に無い", BASICS, "type: fill_blank", "type: fill_in", "schema_invalid"],
      ["4 択の選択肢がならすと重複する", BASICS, "[\"throws\", \"is thrown\", \"is throwing\", \"has thrown\"]", "[\"throws\", \"is thrown\", \"Throws\", \"has thrown\"]", "choices_duplicated"],
      ["4 択の選択肢が全角と半角だけ違う", BASICS, "[\"throws\", \"is thrown\", \"is throwing\", \"has thrown\"]", "[\"throws\", \"is thrown\", \"ｔｈｒｏｗｓ\", \"has thrown\"]", "choices_duplicated"],
      ["空所が 2 つの 4 択で、選択肢を区切っていない", BASICS, ONE_BLANK_CHOICE, buildTwoBlankChoice(["cannot be / throws", "is thrown", "can be / is thrown", "cannot be / has thrown"]), "choice_blank_words_mismatch"],
      ["空所が 2 つの 4 択で、選択肢を 3 つに区切った", BASICS, ONE_BLANK_CHOICE, buildTwoBlankChoice(["cannot be / throws", "cannot / be / is thrown", "can be / is thrown", "cannot be / has thrown"]), "choice_blank_words_mismatch"],
      ["空所が 2 つの 4 択で、区切った語が空", BASICS, ONE_BLANK_CHOICE, buildTwoBlankChoice(["cannot be / throws", "cannot be /", "can be / is thrown", "cannot be / has thrown"]), "choice_blank_words_mismatch"],
      ["並べ替えの正解が語の並べ替えでない", BASICS, "\"ignored\", \"in\", \"production.\"]", "\"ignored\", \"on\", \"production.\"]", "reorder_answer_not_permutation"],
      [
        "並べ替えの正解の重複",
        BASICS,
        "      - [\"This\", \"setting\", \"is\", \"ignored\", \"in\", \"production.\"]\n",
        "      - [\"This\", \"setting\", \"is\", \"ignored\", \"in\", \"production.\"]\n      - [\"This\", \"setting\", \"is\", \"ignored\", \"in\", \"production.\"]\n",
        "reorder_answers_duplicated",
      ],
      [
        "並べ替えの語が最初から正解の並び",
        BASICS,
        "tokens: [\"is\", \"in\", \"ignored\", \"This\", \"production.\", \"setting\"]",
        "tokens: [\"This\", \"setting\", \"is\", \"ignored\", \"in\", \"production.\"]",
        "reorder_tokens_solved",
      ],
      ["穴埋めの候補が答えの入力の上限（200 文字）を超える", BASICS, "accepted: [\"is called\", \"gets called\"]", `accepted: ["is called", "${"a".repeat(201)}"]`, "schema_invalid"],
      ["並べ替えの語が答えの入力の上限（100 文字）を超える", BASICS, "\"production.\", \"setting\"]", `"${"a".repeat(101)}", "setting"]`, "schema_invalid"],
      ["穴埋めの空所が 2 つ", BASICS, "handler ____ (call)", "____ handler ____ (call)", "fill_blank_blank_count"],
      ["穴埋めの accepted がならすと重複する", BASICS, "accepted: [\"is called\", \"gets called\"]", "accepted: [\"is called\", \"Is  called\"]", "accepted_duplicated"],
      ["穴埋めの accepted が末尾のピリオドだけ違う（採点で同じ答え）", BASICS, "accepted: [\"is called\", \"gets called\"]", "accepted: [\"is called\", \"is called.\"]", "accepted_duplicated"],
      ["穴埋めの accepted が全角と半角だけ違う（採点で同じ答え）", BASICS, "accepted: [\"is called\", \"gets called\"]", "accepted: [\"is called\", \"ｉｓ　ｃａｌｌｅｄ\"]", "accepted_duplicated"],
      ["穴埋めの accepted にかながある（web が送らない答え）", BASICS, "accepted: [\"is called\", \"gets called\"]", "accepted: [\"is called\", \"いｓ called\"]", "accepted_japanese"],
      ["穴埋めの accepted に和文の句点がある（web が送らない答え）", BASICS, "accepted: [\"is called\", \"gets called\"]", "accepted: [\"is called\", \"gets called。\"]", "accepted_japanese"],
      ["設問のキーの重複", BASICS, "key: handler-called", "key: error-thrown", "duplicate_key"],
      ["例文の id の重複", BASICS, "  - id: request-rejected\n", "  - id: callback-called\n", "duplicate_key"],
      ["節のキーがファイル名と合わない", BASICS, "key: passive-voice.basics", "key: passive-voice.basic", "section_key_mismatch"],
      ["節のキーの形が違う", BASICS, "key: passive-voice.basics", "key: passive-voice.Basics", "schema_invalid"],
      ["節の所要時間が 15 分を超える（境界値）", BASICS, "minutes: 9\n", "minutes: 16\n", "schema_invalid"],
      ["知らない項目", BASICS, "kind: read\n", "kind: read\nlevel: easy\n", "schema_invalid"],
      ["本文のリンク", BASICS, "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\n[参考](https://example.com)", "unsupported_syntax"],
      ["本文の引用", BASICS, "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\n> 引用", "unsupported_syntax"],
      ["本文の斜体", BASICS, "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\nこれは *斜体* です。", "unsupported_syntax"],
      ["本文の #### 見出し", BASICS, "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\n#### 小見出し", "unsupported_syntax"],
      ["本文の # の後に空白の無い見出し", BASICS, "## 形：be 動詞 + 過去分詞", "##形：be 動詞 + 過去分詞", "unsupported_syntax"],
      ["本文の # の後に全角の空白がある見出し", BASICS, "## 形：be 動詞 + 過去分詞", "##　形：be 動詞 + 過去分詞", "unsupported_syntax"],
      ["本文の { の前に空白のある :::note", BASICS, ":::note{tone=\"pitfall\"}", ":::note {tone=\"pitfall\"}", "unsupported_syntax"],
      ["本文の [[ ]]", BASICS, "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\nこれは [[受動態]] の例。", "highlight_in_body"],
      ["frontmatter に無い例文", BASICS, "::example{#callback-called}", "::example{#callback-called}\n\n::example{#no-such-example}", "reference_not_found"],
      ["本文で使っていない例文", BASICS, "::example{#variable-used}", "", "reference_unused"],
      ["閉じていない :::note", BASICS, "の意味を取り違える。\n:::", "の意味を取り違える。", "note_unbalanced"],
      ["例文に [[...]] が無い", BASICS, "This callback [[is called]] after", "This callback is called after", "highlight_invalid"],
      ["例文の [[...]] の中に [ と ] がある", BASICS, "This callback [[is called]] after", "This callback [[is called[0]]] after", "highlight_invalid"],
      ["例文の ]] と [[ が逆向き", BASICS, "This callback [[is called]] after", "This callback ]]is called[[ after", "highlight_invalid"],
      ["例文の先頭の [[ が閉じていない", BASICS, "\"[[Is]] this variable", "\"[[Is this variable", "highlight_invalid"],
      ["構文図の区切りが文と合わない", BASICS, "{ text: \"was\", role: be", "{ text: \"is\", role: be", "figure_segments_mismatch"],
      ["構文図の role が一覧に無い", BASICS, "role: agent", "role: actor", "schema_invalid"],
      ["sections の順とファイルの順", CHAPTER, "  - passive-voice.basics\n  - passive-voice.tenses-and-modals\n", "  - passive-voice.tenses-and-modals\n  - passive-voice.basics\n", "section_order_mismatch"],
      ["章のキーがディレクトリ名と合わない", CHAPTER, "key: passive-voice", "key: passive", "chapter_key_mismatch"],
      ["章の required_plan が一覧に無い", CHAPTER, "required_plan: free", "required_plan: premium", "schema_invalid"],
      ["章の中で status がそろわない", TEST, "status: draft", "status: published", "chapter_status_mixed"],
      ["章末テストのキー", TEST, "key: passive-voice.test", "key: passive-voice.exam", "test_key_mismatch"],
      ["部の level が無い", "_book.yaml", "    level: basic\n", "", "schema_invalid"],
    ])("%s でエラーになる", (_label, file, from, to, code) => {
      expect(findErrorCodes(replaceInFile(readSampleFiles(), file, from, to))).toContain(code)
    })

    it("エラーの場所にファイルの行と設問のキーが付く", () => {
      const files = replaceInFile(readSampleFiles(), BASICS, "    answer: 1\n", "    answer: 4\n")

      const { catalog, issues } = buildGrammarCatalog({ files })

      expect(catalog).toBeNull()
      expect(issues).toEqual([expect.objectContaining({ code: "schema_invalid", level: "error", where: `${BASICS}:50行#error-thrown` })])
    })

    it.each([
      ["欄の抜け", BASICS, "    mistake_ja: \"「エラーを投げる」", "    # mistake_ja: \"「エラーを投げる」", `${BASICS}:44行#error-thrown: mistake_ja が無い（必ず書く）`],
      ["型の違い", BASICS, "    answer: 1\n", "    answer: \"1\"\n", `${BASICS}:50行#error-thrown: answer は数で書く（文字が書かれている）`],
      [
        "選択肢の数の違い",
        BASICS,
        "[\"throws\", \"is thrown\", \"is throwing\", \"has thrown\"]",
        "[\"throws\", \"is thrown\", \"is throwing\"]",
        `${BASICS}:49行#error-thrown: choices は 4 個（今は 3 個）`,
      ],
      ["知らない項目", BASICS, "kind: read\n", "kind: read\nlevel: easy\n", `${BASICS}:6行: 知らない項目 level（書き間違いか、ここには書けない項目）`],
      ["章末テストの範囲の外の数", TEST, "minutes: 10\n", "minutes: 30\n", `${TEST}:3行: minutes は 20 以下（今は 30）`],
      ["文字の欄に数", TEST, "title: 章末テスト：受動態\n", "title: 404\n", `${TEST}:2行: title は文字で書く（数が書かれている。" で囲むと文字になる）`],
      ["一覧から選ぶ欄に文字でない値", CHAPTER, "required_plan: free", "required_plan: 1", `${CHAPTER}:4行: required_plan は free / pro のどれか（数が書かれている）`],
    ])("%s のエラーの文は日本語で、ファイル・行・欄が分かる", (_label, file, from, to, expected) => {
      const { issues } = buildGrammarCatalog({ files: replaceInFile(readSampleFiles(), file, from, to) })

      expect(issues.map(formatContentIssue)).toEqual([`[ERROR] ${expected}（schema_invalid）`])
    })

    it.each([
      ["frontmatter の YAML", "kind: read\n", "kind: read\nkind: solve\n", "kind: solve", "yaml_invalid"],
      ["本文の記法", "## 形：be 動詞 + 過去分詞", "##形：be 動詞 + 過去分詞", "##形", "unsupported_syntax"],
    ])("%s のエラーの場所は、ファイルの行を指す", (_label, from, to, marker, code) => {
      const files = replaceInFile(readSampleFiles(), BASICS, from, to)
      const fileLine = (files.get(BASICS) ?? "").split("\n").findIndex((line) => line.startsWith(marker)) + 1

      const { issues } = buildGrammarCatalog({ files })

      expect(issues).toContainEqual(expect.objectContaining({ code, where: `${BASICS}:${fileLine}行` }))
    })

    it("挿絵の height が 0 なら、0 より大きい数で書くエラーになる（境界値）", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(addIllustration(readSampleFiles()), BASICS, (section) => ({
        ...section,
        figures: section.figures.map((figure) => (figure.kind === "illustration" ? { ...figure, height: 0 } : figure)),
      }))

      expect(buildGrammarCatalog({ files }).issues).toEqual([expect.objectContaining({ code: "schema_invalid", message: "height は 0 より大きい数（今は 0）" })])
    })

    it("読む節の確認問題が 2 問ならエラーになる（境界値）", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), BASICS, (section) => ({ ...section, exercises: section.exercises.slice(0, 2) }))

      expect(findErrorCodes(files)).toContain("section_exercise_count")
    })

    it("解く節の確認問題が 3 問ならエラーになる（境界値）", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), PRACTICE, (section) => ({ ...section, exercises: section.exercises.slice(0, 3) }))

      expect(findErrorCodes(files)).toContain("section_exercise_count")
    })

    it("節の確認問題が 6 問ならエラーになる（境界値）", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), PRACTICE, (section) => ({
        ...section,
        exercises: [...section.exercises, buildChoiceExercise("extra-choice")],
      }))

      expect(findErrorCodes(files)).toContain("section_exercise_count")
    })

    it("節の確認問題が 1 形式だけならエラーになる", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), BASICS, (section) => ({
        ...section,
        exercises: section.exercises.map((exercise) => buildChoiceExercise(exercise.key)),
      }))

      expect(findErrorCodes(files)).toContain("section_exercise_types")
    })

    it("図の id の重複でエラーになる", () => {
      const files = rewriteYaml<SectionFrontmatterInput>(readSampleFiles(), BASICS, (section) => ({ ...section, figures: [...section.figures, section.figures[0]] }))

      expect(findErrorCodes(files)).toContain("duplicate_key")
    })

    it("章の確認問題に穴埋めが無ければエラーになる", () => {
      const files = SECTION_FILES.reduce(
        (current, file) => rewriteYaml<SectionFrontmatterInput>(current, file, (section) => ({ ...section, exercises: replaceFillBlankWithChoice(section.exercises) })),
        readSampleFiles(),
      )

      expect(findErrorCodes(files)).toContain("chapter_exercise_types")
    })

    it("章末テストに穴埋めが無ければエラーになる", () => {
      const files = rewriteYaml<TestInput>(readSampleFiles(), TEST, (test) => ({ ...test, exercises: replaceFillBlankWithChoice(test.exercises) }))

      expect(findErrorCodes(files)).toContain("test_exercise_types")
    })

    it("章末テストの設問に hint_ja があればエラーになる", () => {
      const files = rewriteYaml<TestInput>(readSampleFiles(), TEST, (test) => ({
        ...test,
        exercises: test.exercises.map((exercise, index) => (index === 0 ? { ...exercise, hint_ja: "本文の表を見る" } : exercise)),
      }))

      expect(findErrorCodes(files)).toEqual(["schema_invalid"])
    })

    it("章末テストが 7 問ならエラーになる（境界値）", () => {
      const files = rewriteYaml<TestInput>(readSampleFiles(), TEST, (test) => ({ ...test, exercises: test.exercises.slice(0, 7) }))

      expect(findErrorCodes(files)).toContain("schema_invalid")
    })

    it("章末テストの test.yaml が無ければエラーになる", () => {
      const files = readSampleFiles()
      files.delete(TEST)

      expect(findErrorCodes(files)).toContain("chapter_missing")
    })

    it("節の名前が test ならエラーになる", () => {
      const practice = readSampleFiles().get(PRACTICE) ?? ""
      const files = replaceInFile(
        readSampleFiles().set("passive-voice/05-test.md", practice.replace("key: passive-voice.practice", "key: passive-voice.test")),
        CHAPTER,
        "  - passive-voice.practice\n",
        "  - passive-voice.practice\n  - passive-voice.test\n",
      )

      expect(findErrorCodes(files)).toContain("section_name_reserved")
    })

    it.each(["5-extra.md", "05-Extra.md", "05_extra.md", "extra.md"])("章のディレクトリに名前の形が違う %s があればエラーになる", (fileName) => {
      const files = readSampleFiles().set(`passive-voice/${fileName}`, readSampleFiles().get(PRACTICE) ?? "")

      expect(findErrorCodes(files)).toEqual(["section_order_mismatch"])
    })

    it("同じ名前の節のファイルが 2 つあればエラーになる", () => {
      const basics = readSampleFiles().get(BASICS) ?? ""
      const files = replaceInFile(
        readSampleFiles().set("passive-voice/05-basics.md", basics),
        CHAPTER,
        "  - passive-voice.practice\n",
        "  - passive-voice.practice\n  - passive-voice.basics\n",
      )

      expect(findErrorCodes(files)).toContain("duplicate_key")
    })

    it("_book.yaml に同じ章が 2 回あればエラーになる", () => {
      const files = rewriteYaml<BookInput>(readSampleFiles(), "_book.yaml", (book) => ({
        parts: book.parts.map((part) => ({ ...part, chapters: [...part.chapters, "passive-voice"] })),
      }))

      expect(findErrorCodes(files)).toContain("duplicate_key")
    })

    it("_book.yaml の章のディレクトリが無ければエラーになる", () => {
      const files = rewriteYaml<BookInput>(readSampleFiles(), "_book.yaml", (book) => ({
        parts: book.parts.map((part) => ({ ...part, chapters: [...part.chapters, "no-such-chapter"] })),
      }))

      expect(findErrorCodes(files)).toContain("chapter_missing")
    })
  })
})

describe("findGrammarIllustrationIssues", () => {
  /**
   * 見本の章の 1 つめの節に挿絵を足したカタログを作る。カタログが作れなければ throw する
   */
  const buildCatalogWithIllustration = () => {
    const { catalog } = buildGrammarCatalog({ files: addIllustration(readSampleFiles()) })
    if (!catalog) throw new Error("catalog is null")
    return catalog
  }

  describe("正常系", () => {
    it("挿絵のファイルが 150KB ちょうどならエラーにならない（境界値）", () => {
      const issues = findGrammarIllustrationIssues({
        catalog: buildCatalogWithIllustration(),
        illustrationSizes: new Map([[ILLUSTRATION.src, 150 * 1024]]),
      })

      expect(issues).toEqual([])
    })

    it("挿絵の無い教材なら、挿絵のファイルが 1 つも無くても空", () => {
      const { catalog } = buildGrammarCatalog({ files: readSampleFiles() })
      if (!catalog) throw new Error("catalog is null")

      expect(findGrammarIllustrationIssues({ catalog, illustrationSizes: new Map() })).toEqual([])
    })
  })

  describe("異常系", () => {
    it("挿絵のファイルが無ければエラーになり、場所は節のキーと図の id", () => {
      const issues = findGrammarIllustrationIssues({ catalog: buildCatalogWithIllustration(), illustrationSizes: new Map() })

      expect(issues).toEqual([expect.objectContaining({ code: "illustration_missing", level: "error", where: "passive-voice.basics#lumi-reading" })])
    })

    it("挿絵のファイルが 150KB より大きければエラーになる（境界値）", () => {
      const issues = findGrammarIllustrationIssues({
        catalog: buildCatalogWithIllustration(),
        illustrationSizes: new Map([[ILLUSTRATION.src, 150 * 1024 + 1]]),
      })

      expect(issues.map((issue) => issue.code)).toEqual(["illustration_too_large"])
    })
  })
})

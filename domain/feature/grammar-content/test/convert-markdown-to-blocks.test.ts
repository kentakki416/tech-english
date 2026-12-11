import type { GrammarCatalogExample, GrammarCatalogSentenceDiagram } from "@repo/domain"

import { convertMarkdownToBlocks } from "../src/markdown/convert-markdown-to-blocks"

const EXAMPLE: GrammarCatalogExample = {
  id: "handler-called",
  code: null,
  contextJa: null,
  en: "The handler [[is called]] on every change.",
  enSegments: [
    { highlight: false, text: "The handler " },
    { highlight: true, text: "is called" },
    { highlight: false, text: " on every change." },
  ],
  ja: "handler は変更のたびに呼ばれる。",
  source: "api_reference",
}

const FIGURE: GrammarCatalogSentenceDiagram = {
  id: "passive-structure",
  captionJa: "受動態の骨組み",
  kind: "sentence_diagram",
  segments: [
    { labelJa: "主語", role: "subject", text: "The request" },
    { labelJa: "be 動詞", role: "be", text: "was" },
    { labelJa: "過去分詞", role: "past_participle", text: "rejected" },
  ],
  sentence: "The request was rejected.",
}

/**
 * 見本の節（passive-voice/01-basics.md）と同じく、本文の 1 行目をファイルの 71 行目にする
 */
const BODY_FIRST_LINE = 71

/**
 * 見本の節の本文として、例文・図（既定は無し）を渡して本文の Markdown をブロックに変換する
 */
const convertBody = (
  body: string,
  { examples = [], figures = [] }: { examples?: GrammarCatalogExample[], figures?: GrammarCatalogSentenceDiagram[] } = {},
): ReturnType<typeof convertMarkdownToBlocks> =>
  convertMarkdownToBlocks({
    body,
    examples: new Map(examples.map((example) => [example.id, example])),
    figures: new Map(figures.map((figure) => [figure.id, figure])),
    firstLine: BODY_FIRST_LINE,
    where: "passive-voice/01-basics.md",
  })

/**
 * 例文・図の無い節の本文として Markdown を変換し、検査のエラーのコードを並べる
 */
const findErrorCodes = (body: string): string[] => convertBody(body).issues.map((issue) => issue.code)

describe("convertMarkdownToBlocks", () => {
  describe("正常系", () => {
    it("見出しは ## と ### を順に heading-1・heading-2 の anchor にする", () => {
      expect(convertBody("## 形\n\n### 読み方").blocks).toEqual([
        { anchor: "heading-1", level: 2, text: "形", type: "heading" },
        { anchor: "heading-2", level: 3, text: "読み方", type: "heading" },
      ])
    })

    it("段落の強調・コード・強調の中のコードを run に分ける", () => {
      expect(convertBody("前 **強調** と `code` と **太字 `is` の中**").blocks).toEqual([
        {
          runs: [
            { bold: false, code: false, text: "前 " },
            { bold: true, code: false, text: "強調" },
            { bold: false, code: false, text: " と " },
            { bold: false, code: true, text: "code" },
            { bold: false, code: false, text: " と " },
            { bold: true, code: false, text: "太字 " },
            { bold: true, code: true, text: "is" },
            { bold: true, code: false, text: " の中" },
          ],
          type: "paragraph",
        },
      ])
    })

    it("隣り合う同じ印の run は 1 つにまとめる", () => {
      expect(convertBody("**外 __中__ 外**").blocks).toEqual([{ runs: [{ bold: true, code: false, text: "外 中 外" }], type: "paragraph" }])
    })

    it("箇条書きと番号付きの箇条書きを list にする", () => {
      expect(convertBody("- あ\n- **い**\n\n1. 一\n2. 二").blocks).toEqual([
        {
          items: [[{ bold: false, code: false, text: "あ" }], [{ bold: true, code: false, text: "い" }]],
          ordered: false,
          type: "list",
        },
        {
          items: [[{ bold: false, code: false, text: "一" }], [{ bold: false, code: false, text: "二" }]],
          ordered: true,
          type: "list",
        },
      ])
    })

    it("表を見出しの行と本文の行に分ける", () => {
      expect(convertBody("| 形 | 例 |\n| --- | --- |\n| 受動態 | `is called` |").blocks).toEqual([
        {
          header: [[{ bold: false, code: false, text: "形" }], [{ bold: false, code: false, text: "例" }]],
          rows: [[[{ bold: false, code: false, text: "受動態" }], [{ bold: false, code: true, text: "is called" }]]],
          type: "table",
        },
      ])
    })

    it("コードブロックの lang が無ければ null にする", () => {
      expect(convertBody("```ts\nconst a = 1\n```\n\n```\nnpm test\n```").blocks).toEqual([
        { lang: "ts", text: "const a = 1", type: "code" },
        { lang: null, text: "npm test", type: "code" },
      ])
    })

    it("::example と ::figure に frontmatter の例文と図を入れる", () => {
      const { blocks, issues } = convertBody("::example{#handler-called}\n\n::figure{#passive-structure}", { examples: [EXAMPLE], figures: [FIGURE] })

      expect(issues).toEqual([])
      expect(blocks).toEqual([
        { example: EXAMPLE, type: "example" },
        { figure: FIGURE, type: "figure" },
      ])
    })

    it(":::note の中の段落と箇条書きを note のブロックにする", () => {
      expect(convertBody(":::note{tone=\"tip\"}\n段落\n\n- 項目\n:::").blocks).toEqual([
        {
          blocks: [
            { runs: [{ bold: false, code: false, text: "段落" }], type: "paragraph" },
            { items: [[{ bold: false, code: false, text: "項目" }]], ordered: false, type: "list" },
          ],
          tone: "tip",
          type: "note",
        },
      ])
    })

    it("コードブロックの中の # と : で始まる行と、note を閉じる ::: はエラーにしない", () => {
      expect(convertBody("```sh\n# install\n:q\n```\n\n:::note{tone=\"tip\"}\n段落\n:::").issues).toEqual([])
    })
  })

  describe("異常系", () => {
    it.each([
      ["#### の見出し", "#### 小見出し"],
      ["入れ子の箇条書き", "- 親\n  - 子"],
      ["2 段落の箇条書きの項目", "- 1 段落目\n\n  2 段落目"],
      ["tone が一覧に無い :::note", ":::note{tone=\"info\"}\n段落\n:::"],
      ["note 以外の囲み", ":::warning{tone=\"tip\"}\n段落\n:::"],
      ["知らない ::", "::video{#intro}"],
      ["text directive", "これは :abc です。"],
      ["区切り線", "段落\n\n---\n\n段落"],
      ["HTML", "<div>本文</div>"],
      ["画像", "![図](figure.png)"],
      ["リンク", "[参考](https://example.com)"],
      ["引用", "> 引用"],
      ["斜体", "これは *斜体* です。"],
      ["打ち消し線", "これは ~~古い~~ 書き方。"],
    ])("%s は使えない記法のエラーになる", (_label, body) => {
      expect(findErrorCodes(body)).toContain("unsupported_syntax")
    })

    it.each([
      ["::example のラベル", "::example[ラベル]{#handler-called}"],
      ["::example の id 以外の属性", "::example{#handler-called .wide}"],
      ["::figure の id 以外の属性", "::figure{#passive-structure size=\"large\"}"],
      [":::note のラベル", ":::note[題]{tone=\"tip\"}\n段落\n:::"],
      [":::note の tone 以外の属性", ":::note{tone=\"tip\" title=\"注意\"}\n段落\n:::"],
    ])("%s は使えない記法のエラーになる", (_label, body) => {
      const { issues } = convertBody(body, { examples: [EXAMPLE], figures: [FIGURE] })

      expect(issues.map((issue) => issue.code)).toContain("unsupported_syntax")
    })

    it.each([
      ["# の後に空白の無い見出し", "##形"],
      ["# の後に全角の空白がある見出し", "##　形"],
      ["全角の ＃ で書いた見出し", "＃＃　形"],
      ["段落の 2 行目の、# の後に空白の無い見出し", "段落\n##形"],
      ["{ の前に空白のある :::note", ":::note {tone=\"tip\"}\n段落\n:::"],
      ["{ の前に空白のある ::example", "::example {#handler-called}"],
      [": で始まる行", ": 説明"],
    ])("remark が見出しやディレクティブと読まない %s は使えない記法のエラーになる", (_label, body) => {
      expect(findErrorCodes(body)).toEqual(["unsupported_syntax"])
    })

    it.each([
      ["文字の無い見出し", "##"],
      ["全角の空白で始まる見出し", "## 　形"],
      ["段落の次の行の --- で作られる下線の見出し", "段落\n---"],
      ["段落の次の行の - で作られる下線の見出し", "段落\n-"],
    ])("%s は使えない記法のエラーになる", (_label, body) => {
      expect(findErrorCodes(body)).toEqual(["unsupported_syntax"])
    })

    it("行の先頭の text directive は、使えない記法のエラーを 1 つだけ出す", () => {
      expect(findErrorCodes(":abc です")).toEqual(["unsupported_syntax"])
    })

    it("書き損じの行のエラーの場所に、ファイルの行を付ける", () => {
      expect(convertBody("段落\n\n##形").issues).toEqual([
        expect.objectContaining({ code: "unsupported_syntax", where: "passive-voice/01-basics.md:73行" }),
      ])
    })

    it("使えない記法のエラーの場所に、ファイルの行を付ける", () => {
      expect(convertBody("段落\n\n> 引用").issues).toEqual([
        expect.objectContaining({ code: "unsupported_syntax", where: "passive-voice/01-basics.md:73行" }),
      ])
    })

    it("本文の [[ ]] はエラーになる", () => {
      expect(findErrorCodes("これは [[受動態]] の例。")).toEqual(["highlight_in_body"])
    })

    it("本文の [[ ]] のエラーの場所は、段落の中の [[ のある行を指す", () => {
      expect(convertBody("1 行目\n2 行目の [[受動態]]").issues).toEqual([
        expect.objectContaining({ code: "highlight_in_body", where: "passive-voice/01-basics.md:72行" }),
      ])
    })

    it("frontmatter に無い例文のエラーの場所は、::example の行を指す", () => {
      expect(convertBody("段落\n\n::example{#no-such-example}").issues).toEqual([
        expect.objectContaining({ code: "reference_not_found", where: "passive-voice/01-basics.md:73行" }),
      ])
    })

    it.each([
      ["frontmatter に無い例文", "::example{#no-such-example}"],
      ["id の無い例文", "::example"],
      ["frontmatter に無い図", "::figure{#no-such-figure}"],
    ])("%s はエラーになる", (_label, body) => {
      expect(findErrorCodes(body)).toEqual(["reference_not_found"])
    })

    it("本文で使っていない例文と図はエラーになる", () => {
      const { issues } = convertBody("段落", { examples: [EXAMPLE], figures: [FIGURE] })

      expect(issues.map((issue) => issue.code)).toEqual(["reference_unused", "reference_unused"])
    })
  })
})

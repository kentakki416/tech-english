import { createHash } from "node:crypto"

import { extractDocument, type ExtractDocumentInput } from "../../src/document"

import { buildWords, readFixture } from "./helpers"

const GO_DOC_INPUT: ExtractDocumentInput = {
  content: readFixture("go-doc.html"),
  contentSelector: "main article",
  excludeSelectors: [".feedback"],
  fallbackTitle: "/doc/tidy",
  format: "html",
  url: "https://go.example.dev/doc/tidy",
}

/**
 * 1 語の見出し（##）と段落で、見出しを含めてちょうど wordCount 語の節を Markdown で作る
 */
const buildMarkdownSection = (title: string, wordCount: number): string => `## ${title}\n\n${buildWords(wordCount - 1)}.\n`

describe("extractDocument", () => {
  describe("正常系", () => {
    it("Markdown を見出し単位で切り分け、条件を満たす塊だけを candidates にする", () => {
      const content = [
        "# Guide",
        buildMarkdownSection("Alpha", 300),
        buildMarkdownSection("Beta", 400),
        buildMarkdownSection("Gamma", 50),
        "## Links\n",
        Array.from({ length: 60 }, (_, index) => `- [Link number ${index}](/link/${index})`).join("\n"),
      ].join("\n")

      const result = extractDocument({ content, fallbackTitle: "docs/guide.md", format: "markdown" })

      expect(result.title).toBe("Guide")
      expect(result.chunks.map(({ rejectReasons, title, wordCount }) => ({ rejectReasons, title, wordCount }))).toEqual([
        { rejectReasons: [], title: "Guide", wordCount: 301 },
        { rejectReasons: [], title: "Beta", wordCount: 400 },
        { rejectReasons: ["not_prose"], title: "Gamma", wordCount: 231 },
      ])
      expect(result.candidates.map(({ title }) => title)).toEqual(["Guide", "Beta"])
      expect(result.wordCount).toBe(932)
    })

    it("箇条書きの項目の見出しは、節を区切らず、保存する形のブロックに印を残さない", () => {
      const content = `## Parts\n\n${buildWords(150)}.\n\n- **The Basics**\n\n  ${buildWords(100)}.\n`

      const [chunk, ...rest] = extractDocument({ content, fallbackTitle: "docs/parts.md", format: "markdown" }).chunks

      expect(rest).toEqual([])
      expect(chunk?.title).toBe("Parts")
      expect(chunk?.blocks[2]).toStrictEqual({ text: "The Basics", type: "heading" })
    })

    it("タイトルが取れなければ fallbackTitle を使う", () => {
      const result = extractDocument({ content: "Just a paragraph.\n", fallbackTitle: "docs/plain.md", format: "markdown" })

      expect(result.title).toBe("docs/plain.md")
      expect(result.chunks[0]?.title).toBe("docs/plain.md")
    })

    it("大文字だけの見出しは、ブロックとタイトルの両方を本文の書き方に直す", () => {
      const content = `## EVAL DESIGN\n\nEvery eval needs a good design. ${buildWords(200)}.\n`

      const [chunk] = extractDocument({ content, fallbackTitle: "docs/eval.md", format: "markdown" }).chunks

      expect(chunk?.title).toBe("Eval design")
      expect(chunk?.blocks[0]).toEqual({ text: "Eval design", type: "heading" })
    })

    it("HTML も文書全体の contentHash を持つ", () => {
      const result = extractDocument(GO_DOC_INPUT)

      expect(result.title).toBe("Writing Tidy Go Programs")
      expect(result.contentHash).toMatch(/^[0-9a-f]{64}$/)
      expect(result.wordCount).toBeGreaterThan(0)
    })

    it.each([
      ["HTML", GO_DOC_INPUT],
      ["MDX", { content: readFixture("guide.mdx"), fallbackTitle: "guide.mdx", format: "mdx" }],
    ] satisfies [string, ExtractDocumentInput][])("%s：同じ入力で 2 回呼ぶと contentHash と chunks が同じ", (_, input) => {
      const first = extractDocument(input)
      const second = extractDocument(input)

      expect(second.contentHash).toBe(first.contentHash)
      expect(second.chunks).toEqual(first.chunks)
    })
  })

  describe("異常系", () => {
    it("contentSelector に合う要素が無いと chunks が空で wordCount = 0", () => {
      const result = extractDocument({ ...GO_DOC_INPUT, contentSelector: "#does-not-exist" })

      expect(result.chunks).toEqual([])
      expect(result.candidates).toEqual([])
      expect(result.wordCount).toBe(0)
      expect(result.contentHash).toBe(createHash("sha256").update("").digest("hex"))
    })

    it("JavaScript で本文を描画するページは英単語数 0", () => {
      const result = extractDocument({
        content: readFixture("js-rendered.html"),
        contentSelector: null,
        excludeSelectors: [],
        fallbackTitle: "/docs",
        format: "html",
        url: "https://app.example.dev/docs",
      })

      expect(result.wordCount).toBe(0)
      expect(result.chunks).toEqual([])
    })

    it("日本語の文書は not_english で candidates に入らない", () => {
      const content = `# 状態の管理\n\n${"この章では React の useState を使って状態を管理する方法を説明します。".repeat(30)}\n`

      const result = extractDocument({ content, fallbackTitle: "ja.md", format: "markdown" })

      expect(result.chunks[0]?.rejectReasons).toContain("not_english")
      expect(result.candidates).toEqual([])
    })

    it("壊れた .mdx は throw する", () => {
      expect(() => extractDocument({
        content: "# Title\n\n<Sandpack>\n\nThe component is never closed.\n",
        fallbackTitle: "broken.mdx",
        format: "mdx",
      })).toThrow()
    })
  })
})

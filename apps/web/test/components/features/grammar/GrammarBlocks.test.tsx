import { render, screen } from "@testing-library/react"

import type { GrammarBlock, GrammarExample } from "@repo/api-schema"

import { GrammarBlocks } from "@/components/features/grammar/GrammarBlocks"

import { stubScrollAreaWidths } from "../../../helpers/stub-scroll-area-widths"

/**
 * level の見出しのブロックを、text を文字にして作る
 */
const buildHeading = (level: 2 | 3, text: string): GrammarBlock => ({ anchor: text, level, text, type: "heading" })

/**
 * 見出しの行が「意味・例・訳」の表のブロックを、例の文字（exampleText）を変えて作る
 */
const buildMeaningTable = (exampleText: string): GrammarBlock => ({
  header: ["意味", "例", "訳"].map(text => [{ bold: false, code: false, text }]),
  rows: [["推量", exampleText, "〜かもしれない"].map(text => [{ bold: false, code: false, text }])],
  type: "table",
})

/**
 * コードの無い（英文を紙の上に出す）例文のブロックを、英文の区切り（enSegments）を変えて作る
 */
const buildPaperExample = (enSegments: GrammarExample["en_segments"]): GrammarBlock => ({
  example: { id: "paper-example", code: null, context_ja: null, en_segments: enSegments, ja: "例文の和訳。", source: "docs" },
  type: "example",
})

describe("GrammarBlocks", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("コードの枠が中身より狭いときは、本文のコードは言語、例文のコードは出典の名前と学ぶ部分の語で区画にして Tab で移れるようにする", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(
        <GrammarBlocks blocks={[
          { lang: "bash", text: "git commit -m \"The token cache is cleared when the user signs out\"", type: "code" },
          {
            example: {
              id: "tokens-cleared",
              code: "// Cached tokens are cleared when the user signs out.\nclearTokenCache()",
              context_ja: null,
              en_segments: [{ highlight: false, text: "Cached tokens " }, { highlight: true, text: "are cleared" }, { highlight: false, text: " when the user signs out." }],
              ja: "キャッシュしたトークンは、ユーザーがサインアウトしたときに消される。",
              source: "code_comment",
            },
            type: "example",
          },
        ]}
        />,
      )

      expect(screen.getByRole("region", { name: "コード：bash" }).getAttribute("tabindex")).toBe("0")
      expect(screen.getByRole("region", { name: "コード：コードのコメント・are cleared" }).getAttribute("tabindex")).toBe("0")
    })

    it("同じ出典の例文のコードが 2 つはみ出しても、区画の名前が違う", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(
        <GrammarBlocks blocks={[
          {
            example: {
              id: "tokens-cleared",
              code: "// Cached tokens are cleared when the user signs out.",
              context_ja: null,
              en_segments: [{ highlight: false, text: "Cached tokens " }, { highlight: true, text: "are cleared" }, { highlight: false, text: " when the user signs out." }],
              ja: "キャッシュしたトークンは、ユーザーがサインアウトしたときに消される。",
              source: "code_comment",
            },
            type: "example",
          },
          {
            example: {
              id: "request-retried",
              code: "// The request is retried three times before it fails.",
              context_ja: null,
              en_segments: [{ highlight: false, text: "The request " }, { highlight: true, text: "is retried" }, { highlight: false, text: " three times before it fails." }],
              ja: "リクエストは、失敗とする前に 3 回やり直される。",
              source: "code_comment",
            },
            type: "example",
          },
        ]}
        />,
      )

      expect(screen.getAllByRole("region").map(region => region.getAttribute("aria-label"))).toEqual([
        "コード：コードのコメント・are cleared",
        "コード：コードのコメント・is retried",
      ])
    })

    it("見出しの行が同じ表が別の見出しの下で 2 つはみ出しても、いちばん近い前の見出しを足して区画の名前を分ける", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<GrammarBlocks blocks={[
        buildHeading(2, "may の 2 つの意味"),
        buildMeaningTable("It may rain."),
        buildHeading(2, "may not も 2 通りに読める"),
        buildMeaningTable("You may not leave."),
      ]}
      />)

      expect(screen.getAllByRole("region").map(region => region.getAttribute("aria-label"))).toEqual([
        "表：may の 2 つの意味・意味・例・訳",
        "表：may not も 2 通りに読める・意味・例・訳",
      ])
    })

    it("同じ h2 の下を h3 で分けた表は、h3 を足して区画の名前を分ける", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<GrammarBlocks blocks={[
        buildHeading(2, "2 つの物差し"),
        buildHeading(3, "しなければならない ↔ してよい"),
        buildMeaningTable("You must log in."),
        buildHeading(3, "確実 ↔ かもしれない"),
        buildMeaningTable("It might fail."),
      ]}
      />)

      expect(screen.getAllByRole("region").map(region => region.getAttribute("aria-label"))).toEqual([
        "表：しなければならない ↔ してよい・意味・例・訳",
        "表：確実 ↔ かもしれない・意味・例・訳",
      ])
    })

    it("見出しの語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(<GrammarBlocks blocks={[buildHeading(2, "名詞句に、-ed と -ing が両方出るとき")]} />)

      const heading = screen.getByRole("heading", { name: "名詞句に、-ed と -ing が両方出るとき" })
      expect([...heading.querySelectorAll(".whitespace-nowrap")].map(word => word.textContent)).toEqual(["-ed", "-ing"])
    })

    it("例文の英文と場面の語頭のハイフンとその後ろの英字は、ハイフンの後で折らない", () => {
      render(
        <GrammarBlocks blocks={[{
          example: {
            id: "run-with-verbose",
            code: null,
            context_ja: "--verbose の説明",
            en_segments: [{ highlight: true, text: "For more information" }, { highlight: false, text: ", run the command with --verbose." }],
            ja: "くわしい情報は、コマンドを `--verbose` 付きで実行して確かめる。",
            source: "docs",
          },
          type: "example",
        }]}
        />,
      )

      expect(screen.getAllByText("--verbose").map(word => word.classList.contains("whitespace-nowrap"))).toEqual([true, true, true])
    })

    it("例文の場面のバッククォートで囲んだ英語はコードとして表示し、バッククォートを出さない", () => {
      render(
        <GrammarBlocks blocks={[{
          example: {
            id: "overwrite-with-force",
            code: null,
            context_ja: "コマンドの `--force` の説明",
            en_segments: [{ highlight: true, text: "Overwrite the file" }, { highlight: false, text: " without asking for confirmation." }],
            ja: "確認を求めずに、ファイルを上書きする。",
            source: "cli",
          },
          type: "example",
        }]}
        />,
      )

      expect(screen.getByText("--force").closest("code")).not.toBeNull()
      expect(screen.getByText(/の説明$/).textContent).toBe("コマンドの --force の説明")
    })

    it("例文の英文のハイフンを含む 1 語のコードは、行に入るなら丸ごと次の行へ送り、行より長いときだけ行の幅の中で折る", () => {
      render(<GrammarBlocks blocks={[buildPaperExample([
        { highlight: false, text: "The `v1` endpoints still work, " },
        { highlight: true, text: "provided" },
        { highlight: false, text: " you send the `X-Api-Version` header." },
      ])]}
      />)

      // jsdom は幅を計算しないので、箱の幅と折り方を決めるクラスを見る
      expect(screen.getByText("X-Api-Version").closest(".inline-block")?.className.split(" ")).toEqual(expect.arrayContaining(["inline-block", "max-w-full", "break-words"]))
    })

    it("例文の英文の空白を含むコードは、直後の句点と同じ箱に入れて丸ごと次の行へ送り、学ぶ部分の外の句点には蛍光ペンを付けない", () => {
      const { container } = render(<GrammarBlocks blocks={[buildPaperExample([
        { highlight: false, text: "Responses are cached for five minutes " },
        { highlight: true, text: "unless the request sets `Cache-Control: no-store`" },
        { highlight: false, text: "." },
      ])]}
      />)

      const code = screen.getByText("Cache-Control: no-store")
      expect(code.closest(".inline-block")?.textContent).toBe("Cache-Control: no-store.")
      expect(code.closest("mark")).not.toBeNull()
      expect([...container.querySelectorAll("mark")].map(mark => mark.textContent).join("")).toBe("unless the request sets Cache-Control: no-store")
    })

    it("例文の英文の語句のコードと直後の句点は、行の外へはみ出せる中身の幅の箱に入れ、語句のコードも 1 語のコードも句点の前では折らない", () => {
      render(<GrammarBlocks blocks={[
        buildPaperExample([{ highlight: false, text: "To install the dependencies, " }, { highlight: true, text: "run" }, { highlight: false, text: " `npm install`." }]),
        buildPaperExample([{ highlight: false, text: "Ensure that your Node.js version matches the one in " }, { highlight: true, text: "`.nvmrc`" }, { highlight: false, text: "." }]),
      ]}
      />)

      // jsdom は幅を計算しないので、中身の幅にする箱（w-max）を探し、句点がコードと同じ箱に入っていることを確かめる
      const phraseCodeBox = screen.getByText("npm install").closest(".w-max")
      expect(phraseCodeBox?.textContent).toBe("npm install.")
      expect(phraseCodeBox?.querySelector("wbr")).toBeNull()
      const wordCodeBox = screen.getByText(".nvmrc").closest(".inline-block")
      expect(wordCodeBox?.textContent).toBe(".nvmrc.")
      expect(wordCodeBox?.querySelector("wbr")).toBeNull()
    })
  })

  describe("異常系", () => {
    it("言語の無い本文のコードは「コード」だけの名前にする", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<GrammarBlocks blocks={[{ lang: null, text: "npm install", type: "code" }]} />)

      expect(screen.getByRole("region", { name: "コード" })).toBeTruthy()
    })
  })
})

import { render, screen } from "@testing-library/react"

import { GrammarBlocks } from "@/components/features/grammar/GrammarBlocks"

import { stubScrollAreaWidths } from "../../../helpers/stub-scroll-area-widths"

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
  })

  describe("異常系", () => {
    it("言語の無い本文のコードは「コード」だけの名前にする", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      render(<GrammarBlocks blocks={[{ lang: null, text: "npm install", type: "code" }]} />)

      expect(screen.getByRole("region", { name: "コード" })).toBeTruthy()
    })
  })
})

import { buildExampleCodeLabel, buildExampleCodeLines, buildExampleTextParts, isExampleTextInCode } from "@/features/grammar/grammar-example"

const SEGMENTS = [
  { highlight: false, text: "Cached tokens " },
  { highlight: true, text: "are cleared" },
  { highlight: false, text: " when the user signs out." },
]

describe("buildExampleCodeLines", () => {
  describe("正常系", () => {
    it("英文の入った行だけに区切りを付け、前後の文字を残す", () => {
      const lines = buildExampleCodeLines({ code: "// Cached tokens are cleared when the user signs out.\nclearTokenCache()", en_segments: SEGMENTS })

      expect(lines).toEqual([
        {
          segments: [{ highlight: false, text: "// " }, ...SEGMENTS],
          text: "// Cached tokens are cleared when the user signs out.",
        },
        { segments: null, text: "clearTokenCache()" },
      ])
    })
  })

  describe("異常系", () => {
    it("code が無ければ空", () => {
      expect(buildExampleCodeLines({ code: null, en_segments: SEGMENTS })).toEqual([])
    })

    it("英文が入っていない code は、全部の行を印なしで出す", () => {
      expect(buildExampleCodeLines({ code: "clearCache()\nlogout()", en_segments: SEGMENTS })).toEqual([
        { segments: null, text: "clearCache()" },
        { segments: null, text: "logout()" },
      ])
    })
  })
})

describe("buildExampleTextParts", () => {
  describe("正常系", () => {
    it("バッククォートの対が学ぶ部分の印をまたいでも、印の中をコードにしてバッククォートを捨てる", () => {
      const segments = [
        { highlight: false, text: "The `" },
        { highlight: true, text: "legacy" },
        { highlight: false, text: "` option is deprecated." },
      ]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "The " },
        { highlight: true, isCode: true, text: "legacy" },
        { highlight: false, isCode: false, text: " option is deprecated." },
      ])
    })

    it("印の外のコードと、印の中の一部のコード", () => {
      const segments = [
        { highlight: false, text: "The `legacy` option " },
        { highlight: true, text: "is `deprecated`" },
        { highlight: false, text: " now" },
      ]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "The " },
        { highlight: false, isCode: true, text: "legacy" },
        { highlight: false, isCode: false, text: " option " },
        { highlight: true, isCode: false, text: "is " },
        { highlight: true, isCode: true, text: "deprecated" },
        { highlight: false, isCode: false, text: " now" },
      ])
    })

    it("コードの直後の句点は、同じ区切りの中ならコードの after に移す", () => {
      const segments = [{ highlight: false, text: "To install the dependencies, " }, { highlight: true, text: "run" }, { highlight: false, text: " `npm install`." }]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "To install the dependencies, " },
        { highlight: true, isCode: false, text: "run" },
        { highlight: false, isCode: false, text: " " },
        { after: { highlight: false, isCode: false, text: "." }, highlight: false, isCode: true, text: "npm install" },
      ])
    })

    it("印の中のコードの直後の、印の外の句点も、印の無いままコードの after に移す", () => {
      const segments = [
        { highlight: false, text: "Responses are cached for five minutes " },
        { highlight: true, text: "unless the request sets `Cache-Control: no-store`" },
        { highlight: false, text: "." },
      ]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "Responses are cached for five minutes " },
        { highlight: true, isCode: false, text: "unless the request sets " },
        { after: { highlight: false, isCode: false, text: "." }, highlight: true, isCode: true, text: "Cache-Control: no-store" },
      ])
    })

    it("コードの直前の開き括弧は、コードの before に移す", () => {
      const segments = [{ highlight: false, text: "Set the timeout (" }, { highlight: true, text: "`30s`" }, { highlight: false, text: " by default)." }]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "Set the timeout " },
        { before: { highlight: false, isCode: false, text: "(" }, highlight: true, isCode: true, text: "30s" },
        { highlight: false, isCode: false, text: " by default)." },
      ])
    })
  })

  describe("異常系", () => {
    it("対にならないバッククォートは地の文のまま残す", () => {
      const segments = [{ highlight: false, text: "Use ` here " }, { highlight: true, text: "is allowed" }]

      expect(buildExampleTextParts(segments)).toEqual([
        { highlight: false, isCode: false, text: "Use ` here " },
        { highlight: true, isCode: false, text: "is allowed" },
      ])
    })
  })
})

describe("isExampleTextInCode", () => {
  it("英文の入った行が 1 つでもあれば true、無ければ false（コードの後に英文を別に出す）", () => {
    expect(isExampleTextInCode(buildExampleCodeLines({ code: "// Cached tokens are cleared when the user signs out.", en_segments: SEGMENTS }))).toBe(true)
    expect(isExampleTextInCode(buildExampleCodeLines({ code: "clearCache()", en_segments: SEGMENTS }))).toBe(false)
  })
})

describe("buildExampleCodeLabel", () => {
  describe("正常系", () => {
    it("出典の名前の後に学ぶ部分の語を足し、同じ出典の例文でも名前を分ける", () => {
      const cachedTokensLabel = buildExampleCodeLabel({ en_segments: SEGMENTS, source: "code_comment" })
      const retryLabel = buildExampleCodeLabel({
        en_segments: [{ highlight: false, text: "The request " }, { highlight: true, text: "is retried" }, { highlight: false, text: " three times." }],
        source: "code_comment",
      })

      expect(cachedTokensLabel).toBe("コード：コードのコメント・are cleared")
      expect(retryLabel).toBe("コード：コードのコメント・is retried")
    })

    it("学ぶ部分が 2 つあれば、どちらも英文の順に足す", () => {
      const segments = [
        { highlight: false, text: "Each client needs " },
        { highlight: true, text: "an API key" },
        { highlight: false, text: " and " },
        { highlight: true, text: "a URL" },
        { highlight: false, text: " for callbacks." },
      ]

      expect(buildExampleCodeLabel({ en_segments: segments, source: "api_reference" })).toBe("コード：API リファレンス・an API key・a URL")
    })
  })
})

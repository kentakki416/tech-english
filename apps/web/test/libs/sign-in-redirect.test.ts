import { buildSignInHref, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

describe("resolveSafeRedirectPath", () => {
  describe("正常系", () => {
    it("同じオリジンのパスは、クエリと # の先を含めてそのまま返す", () => {
      expect(resolveSafeRedirectPath("/grammar/passive-voice/basics#exercises")).toBe("/grammar/passive-voice/basics#exercises")
      expect(resolveSafeRedirectPath("/history?cursor=abc")).toBe("/history?cursor=abc")
    })
  })

  describe("異常系", () => {
    it("ブラウザがほかのサイトと読む値（`//`・`/\\`・`/` とタブ・`/.//` で始まる・スキームの付いた URL）は null を返す", () => {
      expect(resolveSafeRedirectPath("//evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("/\\evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("/\t/evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("/.//evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("https://evil.example/")).toBeNull()
      expect(resolveSafeRedirectPath("https:evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("https:/evil.example")).toBeNull()
    })

    it("ブラウザが制御文字を除くとほかのサイトになる値（`/` の間に改行・CR、`//` の前に制御文字）は null を返す", () => {
      expect(resolveSafeRedirectPath("/\n/evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("/\r/evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("/\r\n/evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("\u0000//evil.example")).toBeNull()
      expect(resolveSafeRedirectPath("\u001f//evil.example")).toBeNull()
    })

    it("エンコードした `/`・`\\`・`:` は区切りとして読まないので、自分のオリジンのパスのまま返す（`/` で始まらなければ null）", () => {
      expect(resolveSafeRedirectPath("/%2F%2Fevil.example")).toBe("/%2F%2Fevil.example")
      expect(resolveSafeRedirectPath("/%5Cevil.example")).toBe("/%5Cevil.example")
      expect(resolveSafeRedirectPath("/%2F/evil.example")).toBe("/%2F/evil.example")
      expect(resolveSafeRedirectPath("%2F%2Fevil.example")).toBeNull()
      expect(resolveSafeRedirectPath("https%3A%2F%2Fevil.example")).toBeNull()
    })

    it("返したパスはどれも、Location に入れても自分のオリジンのまま", () => {
      const attackValues = ["//evil.example", "/\\evil.example", "/\t/evil.example", "/.//evil.example", "/%2F%2Fevil.example", "/%5Cevil.example", "/\n/evil.example", "/..//evil.example", "/./\\evil.example"]
      for (const value of attackValues) {
        const redirectPath = resolveSafeRedirectPath(value)
        if (redirectPath === null) continue
        expect(new URL(redirectPath, "https://app.example").origin).toBe("https://app.example")
      }
    })

    it("`/` で始まらない値・文字列でない値・512 文字を超える値は null を返す", () => {
      expect(resolveSafeRedirectPath("grammar")).toBeNull()
      expect(resolveSafeRedirectPath("")).toBeNull()
      expect(resolveSafeRedirectPath(null)).toBeNull()
      expect(resolveSafeRedirectPath(`/${"a".repeat(512)}`)).toBeNull()
    })
  })
})

describe("buildSignInHref", () => {
  describe("正常系", () => {
    it("戻る先を redirect のクエリに入れたログイン画面の URL を返す", () => {
      expect(buildSignInHref("/grammar/passive-voice/basics#exercises")).toBe("/sign-in?redirect=%2Fgrammar%2Fpassive-voice%2Fbasics%23exercises")
    })
  })
})

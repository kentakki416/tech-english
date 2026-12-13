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

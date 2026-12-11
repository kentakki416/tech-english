import { isAccessTokenUsable } from "@/libs/token-refresh"

const NOW = Date.parse("2026-12-01T00:00:00Z")

/**
 * 文字列を base64url にする
 */
const encodeBase64Url = (value: string): string => Buffer.from(value).toString("base64url")

/**
 * payload を持つ JWT の形の文字列を作る（署名は検証されないので固定の文字）
 */
const buildToken = (payload: string): string => `${encodeBase64Url("{\"alg\":\"HS256\"}")}.${encodeBase64Url(payload)}.signature`

/**
 * NOW から milliseconds 後に期限が切れる access token を作る
 */
const buildTokenExpiringIn = (milliseconds: number): string => buildToken(JSON.stringify({ exp: (NOW + milliseconds) / 1000 }))

describe("isAccessTokenUsable", () => {
  describe("正常系", () => {
    it("期限まで 1 分より長ければ、そのまま使う", () => {
      expect(isAccessTokenUsable(buildTokenExpiringIn(60_001), NOW)).toBe(true)
    })

    it("期限まで 1 分ちょうどなら、先に更新する", () => {
      expect(isAccessTokenUsable(buildTokenExpiringIn(60_000), NOW)).toBe(false)
    })

    it("期限を過ぎていれば更新する", () => {
      expect(isAccessTokenUsable(buildTokenExpiringIn(-1_000), NOW)).toBe(false)
    })
  })

  describe("異常系", () => {
    it.each([undefined, ""])("cookie が無い（%j）なら更新する", (accessToken) => {
      expect(isAccessTokenUsable(accessToken, NOW)).toBe(false)
    })

    it.each([
      ["payload が無い", "header-only"],
      ["payload が JSON でない", buildToken("not-json")],
      ["exp が数でない", buildToken(JSON.stringify({ exp: "soon" }))],
    ])("%s token は api の判断に任せて、そのまま使う", (_label, accessToken) => {
      expect(isAccessTokenUsable(accessToken, NOW)).toBe(true)
    })
  })
})

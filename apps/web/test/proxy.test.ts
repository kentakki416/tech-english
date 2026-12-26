import { NextRequest } from "next/server"

import { proxy } from "@/proxy"

const { refreshAuthTokens } = vi.hoisted(() => ({ refreshAuthTokens: vi.fn() }))

vi.mock("@/libs/token-refresh", async importOriginal => ({
  ...await importOriginal<typeof import("@/libs/token-refresh")>(),
  refreshAuthTokens,
}))

/**
 * 今から seconds 秒後に期限が切れる、JWT の形の access token を作る（署名は検証されないので固定の文字）
 */
const buildAccessTokenExpiringIn = (seconds: number): string => {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + seconds })).toString("base64url")
  return `${Buffer.from("{\"alg\":\"HS256\"}").toString("base64url")}.${payload}.signature`
}

/**
 * path へのリクエストを、cookies を cookie ヘッダーに入れて作る
 */
const buildRequest = (path: string, cookies: Record<string, string> = {}): NextRequest => new NextRequest(new URL(path, "http://localhost:3000"), {
  headers: { cookie: Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join("; ") },
})

/**
 * リダイレクトのレスポンスの移る先を、パスとクエリで返す（リダイレクトでなければ null）
 */
const readRedirectPath = (response: Response): string | null => {
  const location = response.headers.get("location")
  if (location === null) return null
  const url = new URL(location)
  return `${url.pathname}${url.search}`
}

describe("proxy", () => {
  beforeEach(() => {
    refreshAuthTokens.mockReset()
  })

  describe("正常系", () => {
    it("ログインしている人が /sign-in を開くと、/ へ移す", async () => {
      const response = await proxy(buildRequest("/sign-in", { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(response.status).toBe(307)
      expect(readRedirectPath(response)).toBe("/")
    })

    it("ログインしている人が redirect 付きの /sign-in を開くと、その戻り先へ移す", async () => {
      const response = await proxy(buildRequest("/sign-in?redirect=%2Fgrammar%2Fpassive-voice%2Fbasics%3Fx%3D1", { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(readRedirectPath(response)).toBe("/grammar/passive-voice/basics?x=1")
    })

    it("access token の期限が近く、refresh token で更新できた人が /sign-in を開くと、新しい cookie を付けて / へ移す", async () => {
      refreshAuthTokens.mockResolvedValue({ accessToken: "new-access", kind: "refreshed", refreshToken: "new-refresh" })

      const response = await proxy(buildRequest("/sign-in", { app_access_token: buildAccessTokenExpiringIn(30), app_refresh_token: "old-refresh" }))

      expect(readRedirectPath(response)).toBe("/")
      const setCookie = response.headers.get("set-cookie") ?? ""
      expect(setCookie).toContain("app_access_token=new-access")
      expect(setCookie).toContain("app_refresh_token=new-refresh")
    })

    it("ログインしていない人が /sign-in を開くと、移さずにランディングを出す", async () => {
      const response = await proxy(buildRequest("/sign-in?redirect=%2Fgrammar"))

      expect(readRedirectPath(response)).toBeNull()
      expect(response.headers.get("x-middleware-next")).toBe("1")
    })

    it("ログインしている人が法務の文書の頁を開くと、URL を変えずにログインしている人の版を返す", async () => {
      const response = await proxy(buildRequest("/legal/terms", { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(readRedirectPath(response)).toBeNull()
      expect(response.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/legal/signed-in/terms")
    })

    it("access token の期限が近く、refresh token で更新できた人が法務の文書の頁を開くと、新しい cookie を付けてログインしている人の版を返す", async () => {
      refreshAuthTokens.mockResolvedValue({ accessToken: "new-access", kind: "refreshed", refreshToken: "new-refresh" })

      const response = await proxy(buildRequest("/legal/privacy", { app_access_token: buildAccessTokenExpiringIn(30), app_refresh_token: "old-refresh" }))

      expect(response.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/legal/signed-in/privacy")
      expect(response.headers.get("set-cookie")).toContain("app_access_token=new-access")
    })

    it("ログインしていない人が法務の文書の頁を開くと、そのまま通す", async () => {
      const response = await proxy(buildRequest("/legal/terms"))

      expect(response.headers.get("x-middleware-rewrite")).toBeNull()
      expect(response.headers.get("x-middleware-next")).toBe("1")
    })

    it("ログインしている人がアプリから開く版の法務の頁（/legal/app/{slug}）を開くと、ログインしている人の版に替えずに通す", async () => {
      const response = await proxy(buildRequest("/legal/app/terms", { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(response.headers.get("x-middleware-rewrite")).toBeNull()
      expect(response.headers.get("x-middleware-next")).toBe("1")
    })

    it("ログインしている人が法務の文書の頁でないパスを開くと、そのまま通す", async () => {
      const response = await proxy(buildRequest("/try", { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(response.headers.get("x-middleware-rewrite")).toBeNull()
      expect(response.headers.get("x-middleware-next")).toBe("1")
    })
  })

  describe("異常系", () => {
    it.each([
      ["ログインしていない人", {}],
      ["ログインしている人", { app_access_token: buildAccessTokenExpiringIn(600) }],
    ])("%sが法務のログインしている人の版のパスを直接開くと、同じ文書の頁へ移す", async (_, cookies) => {
      const response = await proxy(buildRequest("/legal/signed-in/terms", cookies))

      expect(response.status).toBe(307)
      expect(readRedirectPath(response)).toBe("/legal/terms")
    })

    it("refresh token が使えない人が法務の文書の頁を開くと、cookie を消してログインしていない人の版を返す", async () => {
      refreshAuthTokens.mockResolvedValue({ kind: "rejected" })

      const response = await proxy(buildRequest("/legal/terms", { app_refresh_token: "revoked-refresh" }))

      expect(response.headers.get("x-middleware-rewrite")).toBeNull()
      expect(response.headers.get("set-cookie")).toContain("app_refresh_token=;")
    })

    it.each([
      ["ほかのサイト", "%2F%2Fevil.example"],
      ["ログイン画面（移り続けないため）", "%2Fsign-in%3Fredirect%3D%252Fsign-in"],
    ])("ログインしている人の redirect が%sなら、/ へ移す", async (_, redirectQuery) => {
      const response = await proxy(buildRequest(`/sign-in?redirect=${redirectQuery}`, { app_access_token: buildAccessTokenExpiringIn(600) }))

      expect(readRedirectPath(response)).toBe("/")
    })

    it("refresh token が使えない人が /sign-in を開くと、cookie を消してランディングを出す", async () => {
      refreshAuthTokens.mockResolvedValue({ kind: "rejected" })

      const response = await proxy(buildRequest("/sign-in", { app_refresh_token: "revoked-refresh" }))

      expect(readRedirectPath(response)).toBeNull()
      expect(response.headers.get("set-cookie")).toContain("app_refresh_token=;")
    })
  })
})

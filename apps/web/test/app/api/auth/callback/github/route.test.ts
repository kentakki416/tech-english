import { NextRequest } from "next/server"

import { GET } from "@/app/api/auth/callback/github/route"

import { peek, PENDING, stubHangingFetch } from "../../../../../helpers/hanging-fetch"

const { setAuthCookies, takeOAuthSession } = vi.hoisted(() => ({
  setAuthCookies: vi.fn(async () => undefined),
  takeOAuthSession: vi.fn(async (): Promise<{ codeVerifier: string, redirectPath?: string, state: string, timezone: string }> => ({ codeVerifier: "verifier-1", state: "state-1", timezone: "Asia/Tokyo" })),
}))

vi.mock("@/libs/auth", () => ({ setAuthCookies, takeOAuthSession }))
vi.mock("@/libs/web-client-ip", () => ({
  buildWebClientIpHeaders: async () => ({ "x-web-client-ip": "198.51.100.1", "x-web-client-ip-secret": "web-client-ip-secret" }),
}))

/**
 * api の GitHub のログインが返す token の応答を作る。isNewUser で初めてのユーザーかを決める
 */
const buildAuthResponse = (isNewUser: boolean) => Response.json({
  access_token: "access-1",
  is_new_user: isNewUser,
  refresh_token: "refresh-1",
  user: { avatar_url: null, created_at: "2026-12-01T00:00:00.000Z", email: "bob@example.com", id: 2, name: "bob", timezone: "Asia/Tokyo" },
})

/**
 * GitHub から code と state を付けて戻ったときの、callback の Route Handler を呼ぶ
 */
const requestCallback = async () => GET(new NextRequest("http://localhost:3000/api/auth/callback/github?code=code-1&state=state-1"))

describe("GET /api/auth/callback/github", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    setAuthCookies.mockClear()
  })

  describe("正常系", () => {
    it("api が token を返せば、cookie に保存してホームへ送る", async () => {
      const fetchMock = vi.fn(async () => buildAuthResponse(false))
      vi.stubGlobal("fetch", fetchMock)

      const res = await requestCallback()

      expect(fetchMock.mock.calls[0]?.at(0)).toBe("http://localhost:8080/api/auth/github")
      expect(setAuthCookies).toHaveBeenCalledWith("access-1", "refresh-1")
      expect(res.headers.get("location")).toBe("http://localhost:3000/")
    })

    it("api に利用者の IP を渡す header を付けて code を引き換える", async () => {
      const fetchMock = vi.fn(async () => buildAuthResponse(false))
      vi.stubGlobal("fetch", fetchMock)

      await requestCallback()

      const init = fetchMock.mock.calls[0]?.at(1) as RequestInit | undefined
      expect(init?.headers).toMatchObject({ "x-web-client-ip": "198.51.100.1", "x-web-client-ip-secret": "web-client-ip-secret" })
    })

    it("初めてのユーザー（api が is_new_user を返す）なら、ホームではなく初回の設定へ送る", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => buildAuthResponse(true)))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/welcome")
    })

    it("ログインの前に戻るパスを保存していれば、そのパスへ送る", async () => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/grammar/passive-voice/basics#exercises", state: "state-1", timezone: "Asia/Tokyo" })
      vi.stubGlobal("fetch", vi.fn(async () => buildAuthResponse(false)))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/grammar/passive-voice/basics#exercises")
    })

    it("初めてのユーザーで戻るパスがあれば、戻るパスを redirect のクエリに付けて初回の設定へ送る", async () => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/grammar/passive-voice/basics", state: "state-1", timezone: "Asia/Tokyo" })
      vi.stubGlobal("fetch", vi.fn(async () => buildAuthResponse(true)))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/welcome?redirect=%2Fgrammar%2Fpassive-voice%2Fbasics")
    })
  })

  describe("異常系", () => {
    it("api が 15 秒たっても応答しないときは、待ち続けずにログイン画面へ戻す", async () => {
      stubHangingFetch()
      const settled = requestCallback()

      await vi.advanceTimersByTimeAsync(14_999)
      expect(await peek(settled)).toBe(PENDING)

      await vi.advanceTimersByTimeAsync(1)
      const res = await peek(settled)
      expect(res === PENDING ? null : res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=auth_failed")
      expect(setAuthCookies).not.toHaveBeenCalled()
    })

    it("api に届かない（通信の失敗）ときも、エラーの画面ではなくログイン画面へ戻す", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => {
        throw new TypeError("fetch failed")
      }))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=auth_failed")
    })

    it.each([
      ["GitHub で拒否された", "?error=access_denied&state=state-1", "oauth_denied"],
      ["code が無い", "?state=state-1", "invalid_request"],
      ["state が保存したものと違う", "?code=code-1&state=state-2", "state_mismatch"],
    ])("%sときは、保存した戻るパスも redirect のクエリに付けてログイン画面へ戻す", async (_, query, error) => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/progress/history?filter=vocabulary", state: "state-1", timezone: "Asia/Tokyo" })
      const fetchMock = vi.fn()
      vi.stubGlobal("fetch", fetchMock)

      const res = await GET(new NextRequest(`http://localhost:3000/api/auth/callback/github${query}`))

      expect(res.headers.get("location")).toBe(`http://localhost:3000/sign-in?error=${error}&redirect=%2Fprogress%2Fhistory%3Ffilter%3Dvocabulary`)
      expect(fetchMock).not.toHaveBeenCalled()
      expect(setAuthCookies).not.toHaveBeenCalled()
    })

    it("api が失敗したときも、保存した戻るパスを redirect のクエリに付けてログイン画面へ戻す", async () => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/grammar/passive-voice/basics", state: "state-1", timezone: "Asia/Tokyo" })
      vi.stubGlobal("fetch", vi.fn(async () => {
        throw new TypeError("fetch failed")
      }))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=auth_failed&redirect=%2Fgrammar%2Fpassive-voice%2Fbasics")
    })

    it("api の応答の形が違うときも、token を cookie に保存せず、保存した戻るパスを redirect のクエリに付けてログイン画面へ戻す", async () => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/grammar/passive-voice/basics", state: "state-1", timezone: "Asia/Tokyo" })
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ access_token: "access-1" })))
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined)

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=auth_failed&redirect=%2Fgrammar%2Fpassive-voice%2Fbasics")
      expect(setAuthCookies).not.toHaveBeenCalled()
      expect(consoleError).toHaveBeenCalledWith("Web GitHub sign-in failed", { error: "ZodError" })
      consoleError.mockRestore()
    })

    it("保存した戻るパスがほかのサイトを指すときは、redirect のクエリを付けずにログイン画面へ戻す", async () => {
      takeOAuthSession.mockResolvedValueOnce({ codeVerifier: "verifier-1", redirectPath: "/\\evil.example", state: "state-1", timezone: "Asia/Tokyo" })

      const res = await GET(new NextRequest("http://localhost:3000/api/auth/callback/github?error=access_denied"))

      expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=oauth_denied")
    })
  })
})

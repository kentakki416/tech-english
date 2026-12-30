import { NextRequest } from "next/server"

import { GET } from "@/app/api/auth/callback/google/route"

import { peek, PENDING, stubHangingFetch } from "../../../../../helpers/hanging-fetch"

const { setAuthCookies } = vi.hoisted(() => ({ setAuthCookies: vi.fn(async () => undefined) }))

vi.mock("next/headers", () => ({
  cookies: async () => ({ delete: () => undefined, get: () => ({ value: "state-1" }) }),
}))
vi.mock("@/libs/auth", () => ({ OAUTH_STATE_COOKIE: "app_oauth_state", setAuthCookies }))
vi.mock("@/libs/web-client-ip", () => ({
  buildWebClientIpHeaders: async () => ({ "x-web-client-ip": "198.51.100.1", "x-web-client-ip-secret": "web-client-ip-secret" }),
}))

/**
 * Google から code と state を付けて戻ったときの、callback の Route Handler を呼ぶ
 */
const requestCallback = async () => GET(new NextRequest("http://localhost:3000/api/auth/callback/google?code=code-1&state=state-1"))

describe("GET /api/auth/callback/google", () => {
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
      const fetchMock = vi.fn(async () => Response.json({
        access_token: "access-1",
        is_new_user: false,
        refresh_token: "refresh-1",
        user: { avatar_url: null, created_at: "2026-12-01T00:00:00.000Z", email: "bob@example.com", id: 2, name: "bob", timezone: "Asia/Tokyo" },
      }))
      vi.stubGlobal("fetch", fetchMock)

      const res = await requestCallback()

      expect(fetchMock.mock.calls[0]?.at(0)).toBe("http://localhost:8080/api/auth/google")
      expect(setAuthCookies).toHaveBeenCalledWith("access-1", "refresh-1")
      expect(res.headers.get("location")).toBe("http://localhost:3000/")
    })

    it("api に利用者の IP を渡す header を付けて code を検証する", async () => {
      const fetchMock = vi.fn(async () => Response.json({
        access_token: "access-1",
        is_new_user: false,
        refresh_token: "refresh-1",
        user: { avatar_url: null, created_at: "2026-12-01T00:00:00.000Z", email: "bob@example.com", id: 2, name: "bob", timezone: "Asia/Tokyo" },
      }))
      vi.stubGlobal("fetch", fetchMock)

      await requestCallback()

      const init = fetchMock.mock.calls[0]?.at(1) as RequestInit | undefined
      expect(init?.headers).toMatchObject({ "x-web-client-ip": "198.51.100.1", "x-web-client-ip-secret": "web-client-ip-secret" })
    })

    it("初めてのユーザー（api が is_new_user を返す）なら、ホームではなく初回の設定へ送る", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({
        access_token: "access-1",
        is_new_user: true,
        refresh_token: "refresh-1",
        user: { avatar_url: null, created_at: "2026-12-01T00:00:00.000Z", email: "bob@example.com", id: 2, name: "bob", timezone: "Asia/Tokyo" },
      })))

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/welcome")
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

    it("api の応答の形が違うときも、token を cookie に保存せずにログイン画面へ戻す", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ access_token: "access-1" })))
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined)

      const res = await requestCallback()

      expect(res.headers.get("location")).toBe("http://localhost:3000/sign-in?error=auth_failed")
      expect(setAuthCookies).not.toHaveBeenCalled()
      expect(consoleError).toHaveBeenCalledWith("Web Google sign-in failed", { error: "ZodError" })
      consoleError.mockRestore()
    })
  })
})

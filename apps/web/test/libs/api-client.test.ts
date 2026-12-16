import { apiClient, ApiClientError } from "@/libs/api-client"

import { peek, PENDING, stubHangingFetch } from "../helpers/hanging-fetch"

vi.mock("@/libs/auth", () => ({ getAccessToken: async () => "access-token" }))
vi.mock("@/libs/web-client-ip", () => ({
  buildWebClientIpHeaders: async () => ({ "x-web-client-ip": "198.51.100.1", "x-web-client-ip-secret": "web-client-ip-secret" }),
}))

describe("apiClient", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("上限より前に応答が届けば、その本文を返し、後から中断しない", async () => {
      const fetchMock = vi.fn(async () => Response.json({ id: 119 }))
      vi.stubGlobal("fetch", fetchMock)

      await expect(apiClient.get("/api/passage/119")).resolves.toEqual({ id: 119 })

      await vi.advanceTimersByTimeAsync(20_000)
      const init = fetchMock.mock.calls[0]?.at(1) as RequestInit | undefined
      expect(init?.signal?.aborted ?? false).toBe(false)
    })

    it("access token と一緒に、利用者の IP を渡す header を付けて呼ぶ", async () => {
      const fetchMock = vi.fn(async () => Response.json({ ok: true }))
      vi.stubGlobal("fetch", fetchMock)

      await apiClient.post("/api/trial/passage/1/grade", { answers: [] })

      const init = fetchMock.mock.calls[0]?.at(1) as RequestInit | undefined
      expect(init?.headers).toMatchObject({
        "Authorization": "Bearer access-token",
        "x-web-client-ip": "198.51.100.1",
        "x-web-client-ip-secret": "web-client-ip-secret",
      })
    })
  })

  describe("異常系", () => {
    it("取得の応答が 15 秒たっても届かないときは、待ち続けずに TimeoutError で失敗する（ApiClientError ではないので、見つからないとは扱われずエラーの画面になる）。待っていた api は、query を除いた method と path で残す", async () => {
      stubHangingFetch()
      const settled = apiClient.get("/api/passage/119?word=closure").catch((error: unknown) => error)

      await vi.advanceTimersByTimeAsync(14_999)
      expect(await peek(settled)).toBe(PENDING)

      await vi.advanceTimersByTimeAsync(1)
      const error = await peek(settled)
      expect(error).toBeInstanceOf(Error)
      expect((error as Error).name).toBe("TimeoutError")
      expect(error).not.toBeInstanceOf(ApiClientError)
      expect((error as Error).message).toBe("API timeout: GET /api/passage/119 (15000ms)")
    })

    it("見出しが届いた後に本文が 15 秒たっても届き終わらないときも、TimeoutError で失敗する", async () => {
      vi.stubGlobal("fetch", vi.fn(async (_input: string, init?: RequestInit) => {
        const body = new ReadableStream({
          /**
           * 本文の始めの一部だけを流し、signal が中断されたら本文の読み込みを失敗にする
           */
          start(stream) {
            stream.enqueue(new TextEncoder().encode("{\"id\":"))
            init?.signal?.addEventListener("abort", () => stream.error(init.signal?.reason))
          },
        })
        return new Response(body, { headers: { "Content-Type": "application/json" }, status: 200 })
      }))
      const settled = apiClient.get("/api/passage/119").catch((error: unknown) => error)

      await vi.advanceTimersByTimeAsync(15_000)

      expect((await peek(settled) as Error).name).toBe("TimeoutError")
    })

    it("送信（POST）も同じ上限で失敗する（呼び出し側は失敗として「もう一度」を出す）", async () => {
      stubHangingFetch()
      const settled = apiClient.post("/api/attempt/160/submit", {}).catch((error: unknown) => error)

      await vi.advanceTimersByTimeAsync(15_000)

      expect((await peek(settled) as Error).name).toBe("TimeoutError")
    })
  })
})

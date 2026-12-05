import { apiClient, ApiClientError } from "@/libs/api-client"

vi.mock("@/libs/auth", () => ({ getAccessToken: async () => "access-token" }))

/**
 * signal が中断されるまで応答しない api（止まった・応答しない api の代わり）
 */
const stubHangingFetch = () => {
  const fetchMock = vi.fn(async (_input: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))
  }))
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

const PENDING = Symbol("pending")

/**
 * 決着していなければ PENDING を返す（待ち続けるかどうかを、テストを止めずに確かめる）
 */
const peek = async <T>(promise: Promise<T>): Promise<T | typeof PENDING> => Promise.race([promise, Promise.resolve(PENDING)])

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

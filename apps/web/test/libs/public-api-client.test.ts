import { ApiClientError } from "@/libs/api-client"
import { publicApiClient } from "@/libs/public-api-client"

vi.mock("@/libs/auth", () => ({ getAccessToken: async () => "access-token" }))

const CACHE_OPTIONS = { revalidate: 3600, tags: ["grammar-content"] }

describe("publicApiClient", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("ログインしていても token を付けず、Next のデータキャッシュの設定を渡す", async () => {
      const fetchMock = vi.fn(async (_input: string, _init: RequestInit & { next?: unknown }) => Response.json({ parts: [] }))
      vi.stubGlobal("fetch", fetchMock)

      await expect(publicApiClient.get("/api/grammar", CACHE_OPTIONS)).resolves.toEqual({ parts: [] })

      const init = fetchMock.mock.calls[0]?.[1]
      expect(new Headers(init?.headers).has("Authorization")).toBe(false)
      expect(init?.next).toEqual(CACHE_OPTIONS)
    })
  })

  describe("異常系", () => {
    it("api の 404 は ApiClientError の 404 にする", async () => {
      vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "not found" }, { status: 404 })))

      const error = await publicApiClient.get("/api/grammar/sections/passive-voice.unknown", CACHE_OPTIONS).catch((caught: unknown) => caught)

      expect(error).toBeInstanceOf(ApiClientError)
      expect((error as ApiClientError).status).toBe(404)
    })

    it("api が 15 秒たっても応答しないときは、待ち続けずに TimeoutError で失敗する", async () => {
      vi.stubGlobal("fetch", vi.fn(async (_input: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(init.signal?.reason))
      })))
      const settled = publicApiClient.get("/api/grammar", CACHE_OPTIONS).catch((caught: unknown) => caught)

      await vi.advanceTimersByTimeAsync(15_000)

      expect((await settled as Error).name).toBe("TimeoutError")
    })
  })
})

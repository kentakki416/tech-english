import { NextRequest } from "next/server"

import { GET } from "@/app/api/vocabulary/words/route"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

vi.mock("@/features/vocabulary/vocabulary.api", () => ({ vocabularyApi: { getWords: vi.fn() } }))

const getWords = vi.mocked(vocabularyApi.getWords)

describe("GET /api/vocabulary/words", () => {
  afterEach(() => {
    getWords.mockReset()
  })

  describe("正常系", () => {
    it("区分と、符号化を戻した見出し語の cursor で api の続きを取って返す", async () => {
      getWords.mockResolvedValue({ next_cursor: null, words: [] })

      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=new&cursor=as+is"))

      expect(res.status).toBe(200)
      expect(await res.json()).toEqual({ next_cursor: null, words: [] })
      expect(getWords).toHaveBeenCalledWith({ cursor: "as is", status: "new" })
    })

    it("探す文字（q）を、前後の空白を除いて api に渡す", async () => {
      getWords.mockResolvedValue({ next_cursor: null, words: [] })

      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=new&q=+opt+&cursor=opt+out+of"))

      expect(res.status).toBe(200)
      expect(getWords).toHaveBeenCalledWith({ cursor: "opt out of", q: "opt", status: "new" })
    })
  })

  describe("異常系", () => {
    it("探す文字が空白だけなら api を呼ばずに 400", async () => {
      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=new&q=+"))

      expect(res.status).toBe(400)
      expect(getWords).not.toHaveBeenCalled()
    })

    it("区分が不正なら api を呼ばずに 400", async () => {
      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=all"))

      expect(res.status).toBe(400)
      expect(getWords).not.toHaveBeenCalled()
    })

    it("api の失敗はその status で返す", async () => {
      getWords.mockRejectedValue(new ApiClientError(401))

      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=learning"))

      expect(res.status).toBe(401)
    })

    it("api に届かなければ 500", async () => {
      getWords.mockRejectedValue(new TypeError("fetch failed"))

      const res = await GET(new NextRequest("http://localhost:3000/api/vocabulary/words?status=learning"))

      expect(res.status).toBe(500)
    })
  })
})

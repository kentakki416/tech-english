import { NextRequest } from "next/server"

import { GET } from "@/app/api/dev/login/route"

import { peek, PENDING, stubHangingFetch } from "../../../../helpers/hanging-fetch"

vi.mock("@/libs/auth", () => ({ setAuthCookies: async () => undefined }))

describe("GET /api/dev/login", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("異常系", () => {
    it("api が 15 秒たっても応答しないときは、待ち続けずに失敗を返す", async () => {
      stubHangingFetch()
      const settled = GET(new NextRequest("http://localhost:3000/api/dev/login?as=bob"))

      await vi.advanceTimersByTimeAsync(14_999)
      expect(await peek(settled)).toBe(PENDING)

      await vi.advanceTimersByTimeAsync(1)
      const res = await peek(settled)
      expect(res === PENDING ? null : res.status).toBe(504)
    })

    it.each(["toString", "__proto__", "constructor", "hasOwnProperty", "carol"])("`?as=%s` のように dev ユーザーの名前でなければ、api を呼ばずに 400 を返す", async (devUserName) => {
      const fetchMock = vi.fn()
      vi.stubGlobal("fetch", fetchMock)

      const res = await GET(new NextRequest(`http://localhost:3000/api/dev/login?as=${devUserName}`))

      expect(res.status).toBe(400)
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })
})

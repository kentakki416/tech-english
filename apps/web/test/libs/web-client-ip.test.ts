import { buildWebClientIpHeaders } from "@/libs/web-client-ip"

const WEB_CLIENT_IP_SECRET = "web-client-ip-secret-at-least-32-characters"

const { mockEnv, requestHeaders } = vi.hoisted(() => ({
  mockEnv: { WEB_CLIENT_IP_SECRET: undefined as string | undefined },
  requestHeaders: { current: new Headers() },
}))

vi.mock("@/env", () => ({ env: mockEnv }))
vi.mock("next/headers", () => ({ headers: async () => requestHeaders.current }))

describe("buildWebClientIpHeaders", () => {
  afterEach(() => {
    mockEnv.WEB_CLIENT_IP_SECRET = undefined
    requestHeaders.current = new Headers()
  })

  describe("正常系", () => {
    it("秘密があれば、Vercel が入れた利用者の IP と秘密を header にする", async () => {
      mockEnv.WEB_CLIENT_IP_SECRET = WEB_CLIENT_IP_SECRET
      requestHeaders.current = new Headers({ "x-vercel-forwarded-for": "198.51.100.1" })

      await expect(buildWebClientIpHeaders()).resolves.toEqual({
        "x-web-client-ip": "198.51.100.1",
        "x-web-client-ip-secret": WEB_CLIENT_IP_SECRET,
      })
    })

    it("利用者の IP が一覧で来たら先頭を使う", async () => {
      mockEnv.WEB_CLIENT_IP_SECRET = WEB_CLIENT_IP_SECRET
      requestHeaders.current = new Headers({ "x-vercel-forwarded-for": "198.51.100.1, 203.0.113.1" })

      await expect(buildWebClientIpHeaders()).resolves.toMatchObject({ "x-web-client-ip": "198.51.100.1" })
    })
  })

  describe("異常系", () => {
    it("秘密が無ければ（手元の開発）、利用者の IP があっても何も付けない", async () => {
      requestHeaders.current = new Headers({ "x-vercel-forwarded-for": "198.51.100.1" })

      await expect(buildWebClientIpHeaders()).resolves.toEqual({})
    })

    it("秘密があっても利用者の IP が分からなければ何も付けない", async () => {
      mockEnv.WEB_CLIENT_IP_SECRET = WEB_CLIENT_IP_SECRET

      await expect(buildWebClientIpHeaders()).resolves.toEqual({})
    })

    it("x-vercel-forwarded-for が無ければ、x-forwarded-for・x-real-ip があっても何も付けない（Vercel の前にプロキシを置くと書き換わるため）", async () => {
      mockEnv.WEB_CLIENT_IP_SECRET = WEB_CLIENT_IP_SECRET
      requestHeaders.current = new Headers({ "x-forwarded-for": "198.51.100.1", "x-real-ip": "198.51.100.1" })

      await expect(buildWebClientIpHeaders()).resolves.toEqual({})
    })
  })
})

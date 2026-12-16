import { render, screen, within } from "@testing-library/react"

import TryPage from "@/app/try/page"

const { getAccessToken } = vi.hoisted(() => ({ getAccessToken: vi.fn() }))

vi.mock("next/navigation", () => ({ usePathname: () => "/try" }))
vi.mock("next/server", async importOriginal => ({ ...await importOriginal<typeof import("next/server")>(), connection: vi.fn() }))
vi.mock("@/libs/auth", () => ({ getAccessToken }))
vi.mock("@/features/trial/trial.api", () => ({ trialApi: { getPassage: vi.fn().mockResolvedValue(null) } }))
vi.mock("@/components/features/trial/TrialScreen", () => ({ TrialScreen: () => null }))

/**
 * ヘッダーのリンクを、文字と行き先の組で並べて返す
 */
const readHeaderLinks = (): Array<[string | null, string | null]> =>
  within(screen.getByRole("banner")).getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])

describe("TryPage", () => {
  beforeEach(() => {
    getAccessToken.mockReset()
  })

  describe("正常系", () => {
    it("access token の cookie がある人には、ヘッダーに「ログイン」を出さず、ロゴと「ホームへ」をホームへのリンクにする", async () => {
      getAccessToken.mockResolvedValue("access-token")

      render(await TryPage())

      expect(readHeaderLinks()).toEqual([
        ["tech-english", "/"],
        ["ホームへ", "/"],
      ])
    })

    it("access token の cookie が無い人には、ロゴと「ログイン」をランディングへのリンクにする", async () => {
      getAccessToken.mockResolvedValue(null)

      render(await TryPage())

      expect(readHeaderLinks()).toEqual([
        ["tech-english", "/sign-in"],
        ["ログイン", "/sign-in"],
      ])
    })
  })
})

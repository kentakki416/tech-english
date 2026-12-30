import { render, screen, within } from "@testing-library/react"

import SignInPage from "@/app/sign-in/page"

vi.mock("next/navigation", () => ({ usePathname: () => "/sign-in" }))
vi.mock("@/features/auth/auth.actions", () => ({ startGitHubOAuthAction: vi.fn() }))
vi.mock("@/components/features/landing/LandingBoardSample", () => ({ LandingBoardSample: () => null }))
vi.mock("@/components/features/landing/LandingReadingDemo", () => ({ LandingReadingDemo: () => null }))
vi.mock("@/components/ui/MotionSettingLumi", () => ({ MotionSettingLumi: () => null }))

describe("SignInPage", () => {
  describe("正常系", () => {
    it("ヘッダーのロゴはランディングへ、「ログイン」は同じ頁の GitHub でログインするボタンの区画へ移る", async () => {
      render(await SignInPage({ searchParams: Promise.resolve({}) }))
      const header = screen.getByRole("banner")

      expect(within(header).getByRole("link", { name: "tech-english" }).getAttribute("href")).toBe("/sign-in")
      expect(within(header).getByRole("link", { name: "ログイン" }).getAttribute("href")).toBe("#sign-in")
      const signInSection = document.getElementById("sign-in")
      expect(signInSection).not.toBeNull()
      expect(within(signInSection as HTMLElement).getByRole("button", { name: "GitHub でログイン" })).toBeTruthy()
    })

    it("高さ 500px 以下では、4 つの機能の札を GitHub でログインするボタンと 1 問試すリンクの後ろへ回す", async () => {
      render(await SignInPage({ searchParams: Promise.resolve({}) }))
      const features = screen.getByRole("region", { name: "4 つの機能と学び方" })
      const column = features.parentElement as HTMLElement

      expect(column).toBe(document.getElementById("sign-in")?.parentElement)
      expect(column).toBe(screen.getByRole("link", { name: "ログインせずに 1 問試す" }).parentElement)
      /**
       * jsdom はスタイルを計算しないので、並びを決めるクラスを見る
       */
      expect(column.className).toContain("short-window:flex-col")
      expect(features.className).toContain("short-window:order-1")
    })

    it("`?error=` が決めた失敗の理由なら、その文を出す", async () => {
      render(await SignInPage({ searchParams: Promise.resolve({ error: "oauth_denied" }) }))

      expect(screen.getByRole("alert").textContent).toBe("GitHub アカウントへのアクセスが拒否されました。")
    })
  })

  describe("異常系", () => {
    it.each(["__proto__", "constructor", "toString", "unknown"])("`?error=%s` のように決めた失敗の理由でなければ、落ちずに既定の文を出す", async (error) => {
      render(await SignInPage({ searchParams: Promise.resolve({ error }) }))

      expect(screen.getByRole("alert").textContent).toBe("エラーが発生しました。")
    })
  })
})

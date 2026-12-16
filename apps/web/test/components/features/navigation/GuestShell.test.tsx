import { render, screen, within } from "@testing-library/react"

import { GuestShell } from "@/components/features/navigation/GuestShell"

vi.mock("next/navigation", () => ({ usePathname: () => "/grammar/passive-voice/basics" }))

/**
 * ヘッダーのリンクを、文字と行き先の組で並べて返す
 */
const readHeaderLinks = (): Array<[string | null, string | null]> =>
  within(screen.getByRole("banner")).getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])

describe("GuestShell", () => {
  describe("正常系", () => {
    it("ログインしていなければ、ロゴをランディングへ、「ログイン」を今の頁へ戻るログイン画面へのリンクにする", () => {
      render(<GuestShell><p>本文</p></GuestShell>)

      expect(readHeaderLinks()).toEqual([
        ["tech-english", "/sign-in"],
        ["ログイン", "/sign-in?redirect=%2Fgrammar%2Fpassive-voice%2Fbasics"],
      ])
    })

    it("ログインしている人には、「ログイン」を出さず、ロゴと「ホームへ」をホームへのリンクにする", () => {
      render(<GuestShell isSignedIn signInHref="/sign-in"><p>本文</p></GuestShell>)

      expect(readHeaderLinks()).toEqual([
        ["tech-english", "/"],
        ["ホームへ", "/"],
      ])
      expect(screen.getByText("本文")).toBeTruthy()
    })
  })
})

import { render, screen, within } from "@testing-library/react"

import SignedInLegalLayout from "@/app/legal/signed-in/layout"

vi.mock("next/navigation", () => ({ usePathname: () => "/legal/terms" }))

describe("SignedInLegalLayout", () => {
  describe("正常系", () => {
    it("ヘッダーに「ログイン」を出さず、ロゴと「ホームへ」はホームへ移り、本文と法務のフッターを出す", () => {
      render(<SignedInLegalLayout><p>利用規約の本文</p></SignedInLegalLayout>)
      const header = screen.getByRole("banner")

      expect(within(header).queryByRole("link", { name: "ログイン" })).toBeNull()
      expect(within(header).getByRole("link", { name: "tech-english" }).getAttribute("href")).toBe("/")
      expect(within(header).getByRole("link", { name: "ホームへ" }).getAttribute("href")).toBe("/")
      expect(screen.getByText("利用規約の本文")).toBeTruthy()
      expect(screen.getByRole("navigation", { name: "規約とポリシー" })).toBeTruthy()
    })
  })
})

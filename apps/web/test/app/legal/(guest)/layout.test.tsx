import { render, screen, within } from "@testing-library/react"

import LegalLayout from "@/app/legal/(guest)/layout"

vi.mock("next/navigation", () => ({ usePathname: () => "/legal/terms" }))

describe("LegalLayout", () => {
  describe("正常系", () => {
    it("ヘッダーのロゴと「ログイン」はランディングへ移り、本文と法務のフッターを出す", () => {
      render(<LegalLayout><p>利用規約の本文</p></LegalLayout>)
      const header = screen.getByRole("banner")

      expect(within(header).getByRole("link", { name: "tech-english" }).getAttribute("href")).toBe("/sign-in")
      expect(within(header).getByRole("link", { name: "ログイン" }).getAttribute("href")).toBe("/sign-in")
      expect(screen.getByText("利用規約の本文")).toBeTruthy()
      expect(screen.getByRole("navigation", { name: "規約とポリシー" })).toBeTruthy()
    })
  })
})

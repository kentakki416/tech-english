import { render, screen, within } from "@testing-library/react"

import { LegalFooter } from "@/components/features/legal/LegalFooter"

describe("LegalFooter", () => {
  describe("正常系", () => {
    it("法務の 4 つの文書へのリンクを、規約とポリシーのナビに並べる", () => {
      render(<LegalFooter />)
      const nav = screen.getByRole("navigation", { name: "規約とポリシー" })

      expect(within(nav).getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["利用規約", "/legal/terms"],
        ["プライバシーポリシー", "/legal/privacy"],
        ["特定商取引法に基づく表記", "/legal/commerce-disclosure"],
        ["外部送信について", "/legal/external-transmission"],
      ])
    })
  })
})

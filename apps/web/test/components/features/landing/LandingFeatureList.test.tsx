import { render, screen, within } from "@testing-library/react"

import { LandingFeatureList } from "@/components/features/landing/LandingFeatureList"

describe("LandingFeatureList", () => {
  describe("正常系", () => {
    it("4 つの機能を、学ぶ順（パス・文法・読解・単語帳）の見出しつきの一覧で出す", () => {
      render(<LandingFeatureList />)

      const items = within(screen.getByRole("list")).getAllByRole("listitem")
      expect(items).toHaveLength(4)
      expect(screen.getAllByRole("heading", { level: 3 }).map(heading => heading.textContent)).toEqual(["パス", "文法", "読解", "単語帳"])
    })

    it("どの機能にも、学び方の中での役割を添える", () => {
      render(<LandingFeatureList />)

      expect(screen.getByText("毎日ここから")).toBeTruthy()
      expect(screen.getByText("毎日の復習")).toBeTruthy()
    })
  })
})

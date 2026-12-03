import { render, screen } from "@testing-library/react"

import { Panel } from "@/components/ui/Panel"

describe("Panel", () => {
  describe("正常系", () => {
    it("as で渡した要素で描き、ランドマークの役割を変えられる", () => {
      render(
        <Panel as="aside">
          <h2>今日の分</h2>
        </Panel>,
      )

      expect(screen.getByRole("complementary").textContent).toBe("今日の分")
    })
  })
})

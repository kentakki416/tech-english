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

    it("aria-labelledby を渡すと、見出しを名前にした区画になる", () => {
      render(
        <Panel aria-labelledby="account-heading">
          <h2 id="account-heading">アカウント</h2>
        </Panel>,
      )

      expect(screen.getByRole("region", { name: "アカウント" })).toBeTruthy()
    })

    it("variant を渡さなければ、ふつうのカードの影で描く", () => {
      render(<Panel aria-label="設定">中身</Panel>)

      const panel = screen.getByRole("region", { name: "設定" })
      expect(panel.className).toContain("shadow-card")
      expect(panel.className).not.toContain("shadow-slab")
    })

    it("variant に slab を渡すと、札の厚みと影で描き、ふつうのカードの影は付けない", () => {
      render(<Panel aria-label="今日の記録" variant="slab">中身</Panel>)

      const panel = screen.getByRole("region", { name: "今日の記録" })
      expect(panel.className).toContain("shadow-slab")
      expect(panel.className).not.toContain("shadow-card")
    })

    it("padding を渡さなければ、四方に同じ内側の余白を取る", () => {
      render(<Panel aria-label="設定">中身</Panel>)

      const panelClasses = screen.getByRole("region", { name: "設定" }).className.split(" ")
      expect(panelClasses).toContain("p-5")
      expect(panelClasses).not.toContain("py-3.5")
    })

    it("padding に compact を渡すと、横の余白はそのままで縦の余白だけを詰める", () => {
      render(<Panel aria-label="次の 1 マス" padding="compact" variant="slab">中身</Panel>)

      const panelClasses = screen.getByRole("region", { name: "次の 1 マス" }).className.split(" ")
      expect(panelClasses).toEqual(expect.arrayContaining(["px-5", "py-3.5"]))
      expect(panelClasses).not.toContain("p-5")
    })
  })
})

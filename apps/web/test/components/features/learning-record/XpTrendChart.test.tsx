import { render, screen, within } from "@testing-library/react"

import { XpTrendChart } from "@/components/features/learning-record/XpTrendChart"

/**
 * 2026-09-21 から始まる 12 週。xpList で週ごとの XP を渡す
 */
const buildWeeks = (xpList: number[]) => xpList.map((xp, index) => ({
  end: new Date(Date.UTC(2026, 8, 27 + index * 7)).toISOString().slice(0, 10),
  start: new Date(Date.UTC(2026, 8, 21 + index * 7)).toISOString().slice(0, 10),
  xp,
}))

describe("XpTrendChart", () => {
  describe("正常系", () => {
    it("見出しの横に累計と今週の XP を出し、12 週を週と XP の読み上げの文で並べる", () => {
      render(<XpTrendChart thisWeekXp={51} totalXp={255} weeks={buildWeeks([20, 26, 21, 15, 12, 11, 22, 18, 11, 28, 20, 51])} />)

      const section = screen.getByRole("region", { name: "XP の推移" })
      expect(section.textContent).toContain("累計 255 XP")
      expect(section.textContent).toContain("今週 51 XP")
      const items = within(screen.getByRole("list", { name: "直近 12 週の XP" })).getAllByRole("listitem")
      expect(items).toHaveLength(12)
      expect(items[0].querySelector(".sr-only")?.textContent).toBe("9月21日（月）からの週 20 XP")
      expect(items[11].querySelector(".sr-only")?.textContent).toBe("12月7日（月）からの週（今週） 51 XP")
    })
  })

  describe("異常系", () => {
    it("XP が無ければ棒を出さず、XP のため方を出す", () => {
      render(<XpTrendChart thisWeekXp={0} totalXp={0} weeks={buildWeeks(Array.from({ length: 12 }, () => 0))} />)

      expect(screen.queryByRole("list", { name: "直近 12 週の XP" })).toBeNull()
      expect(screen.getByRole("region", { name: "XP の推移" }).textContent).toContain("まだ XP はありません。")
    })
  })
})

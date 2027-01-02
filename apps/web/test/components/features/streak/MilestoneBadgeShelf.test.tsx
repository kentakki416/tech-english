import { render, screen, within } from "@testing-library/react"

import { MilestoneBadgeShelf } from "@/components/features/streak/MilestoneBadgeShelf"

describe("MilestoneBadgeShelf", () => {
  describe("正常系", () => {
    it("節目のバッジを見出しの付いた一覧で並べ、取ったものは達成、まだのものはあと何日かを読み上げる", () => {
      render(
        <MilestoneBadgeShelf
          milestones={[
            { days: 7, is_achieved: true, remaining_days: 0 },
            { days: 30, is_achieved: false, remaining_days: 28 },
          ]}
        />,
      )

      const items = within(screen.getByRole("region", { name: "節目のバッジ" })).getAllByRole("listitem")
      expect(items).toHaveLength(2)
      expect(within(items[0]).queryByText("連続 7 日のバッジ、達成")).not.toBeNull()
      expect(within(items[1]).queryByText("連続 30 日のバッジ、あと 28 日")).not.toBeNull()
    })

    it("360px 未満では、節目の下の「あと N 日」の字を 11px にする", () => {
      render(<MilestoneBadgeShelf milestones={[{ days: 365, is_achieved: false, remaining_days: 365 }]} />)

      expect(screen.getByText("あと 365 日").className).toContain("max-[360px]:text-[11px]")
    })
  })

  describe("異常系", () => {
    it("節目が無ければ（古い api の返事）何も出さない", () => {
      const { container } = render(<MilestoneBadgeShelf milestones={[]} />)

      expect(container.innerHTML).toBe("")
    })
  })
})

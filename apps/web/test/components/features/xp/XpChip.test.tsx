import { render, screen } from "@testing-library/react"

import { XpChip } from "@/components/features/xp/XpChip"

describe("XpChip", () => {
  describe("正常系", () => {
    it("累計・レベル・次のレベルまでの XP を 1 つの文で読み上げ、レベルを「Lv」と数で出す", () => {
      render(<XpChip level={{ current: 4, progress_xp: 20, remaining_xp: 40 }} total={120} />)

      expect(screen.getByText("累計 120 XP、レベル 4、次のレベルまで 40 XP")).toBeTruthy()
      expect(screen.getByText("Lv")).toBeTruthy()
      expect(screen.getByText("4")).toBeTruthy()
    })

    it("レベルの輪を、今のレベルで貯めた XP の割合（20 / 60）だけ満たす", () => {
      const { container } = render(<XpChip level={{ current: 4, progress_xp: 20, remaining_xp: 40 }} total={120} />)

      const circles = container.querySelectorAll("circle")
      expect(circles).toHaveLength(2)
      expect(circles[1]?.getAttribute("stroke-dasharray")).toBe("33 100")
    })

    it("縦に積んでも同じ文で読み上げる", () => {
      render(<XpChip isStacked level={{ current: 1, progress_xp: 0, remaining_xp: 20 }} total={0} />)

      expect(screen.getByText("累計 0 XP、レベル 1、次のレベルまで 20 XP")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("レベルが無い（古い api の返事）ときは、レベルの輪を出さずに累計だけを読み上げる", () => {
      render(<XpChip level={null} total={17} />)

      expect(screen.getByText("累計 17 XP")).toBeTruthy()
      expect(screen.queryByText("Lv")).toBeNull()
    })
  })
})

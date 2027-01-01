import { render, screen } from "@testing-library/react"

import { LEVEL_RING_FILL_ATTRIBUTE, XpChip } from "@/components/features/xp/XpChip"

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

      const levelRingCircles = container.querySelector("svg")?.querySelectorAll("circle")
      expect(levelRingCircles).toHaveLength(2)
      expect(levelRingCircles?.[1]?.getAttribute("stroke-dasharray")).toBe("33 100")
    })

    it("レベルの輪の上に、満ちた輪を印（LEVEL_RING_FILL_ATTRIBUTE）を付けて見えない形で重ねる", () => {
      const { container } = render(<XpChip level={{ current: 4, progress_xp: 20, remaining_xp: 40 }} total={120} />)

      const ringFill = container.querySelector(`[${LEVEL_RING_FILL_ATTRIBUTE}]`)
      expect(ringFill?.classList.contains("opacity-0")).toBe(true)
      expect(ringFill?.querySelectorAll("circle")[1]?.getAttribute("stroke-dasharray")).toBe("100 100")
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

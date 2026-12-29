import { render } from "@testing-library/react"

import { ProgressRing } from "@/components/ui/ProgressRing"

describe("ProgressRing", () => {
  describe("正常系", () => {
    it("進みの分だけ、満ちる輪の線を百分率の長さで描く", () => {
      const { container } = render(<ProgressRing ratio={0.25} size="sm" tone="select" />)

      const circles = container.querySelectorAll("circle")
      expect(circles).toHaveLength(2)
      expect(circles[1]?.getAttribute("stroke-dasharray")).toBe("25 100")
      expect(circles[1]?.getAttribute("class")).toContain("stroke-select")
    })

    it("輪の中に children を重ね、輪ごと読み上げない", () => {
      const { container, getByText } = render(<ProgressRing ratio={1} size="md" tone="primary"><span>7</span></ProgressRing>)

      expect(getByText("7")).toBeTruthy()
      expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true")
    })
  })

  describe("境界値", () => {
    it("進みが 0 なら、満ちる輪の線を描かず、下地の輪だけにする", () => {
      const { container } = render(<ProgressRing ratio={0} size="sm" tone="select" />)

      expect(container.querySelectorAll("circle")).toHaveLength(1)
    })
  })
})

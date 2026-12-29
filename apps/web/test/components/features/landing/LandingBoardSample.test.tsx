import { render, screen } from "@testing-library/react"

import { LandingBoardSample } from "@/components/features/landing/LandingBoardSample"
import { calculateLandingBoardLayout, LANDING_BOARD_SAMPLE_TILES } from "@/features/landing/landing-board-sample"

describe("LandingBoardSample", () => {
  describe("正常系", () => {
    it("ボードの見本を、説明を名前にした図として出す", () => {
      render(<LandingBoardSample />)

      expect(screen.getByRole("figure", { name: /ホームのボードの見本/ })).toBeTruthy()
    })

    it("見本のマスとカードは押せない（リンクもボタンも置かない）", () => {
      render(<LandingBoardSample />)

      expect(screen.queryAllByRole("link", { hidden: true })).toHaveLength(0)
      expect(screen.queryAllByRole("button", { hidden: true })).toHaveLength(0)
    })

    it("つなぎごとに溝と点線（4 本）を、済んだマスから出るつなぎには済んだ区間の光（2 本）を描き、現在地のルミの足元に床の光の輪を 1 つ出す", () => {
      const { container } = render(<LandingBoardSample />)

      const { connectorPaths } = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)
      const litConnectorCount = LANDING_BOARD_SAMPLE_TILES.slice(0, connectorPaths.length).filter(tile => tile.state === "completed").length
      const connectorPathElements = Array.from(container.querySelectorAll("path")).filter(path => connectorPaths.includes(path.getAttribute("d") ?? ""))
      expect(connectorPathElements).toHaveLength(connectorPaths.length * 4 + litConnectorCount * 2)
      expect(container.querySelectorAll("[data-lumi-part='glow']")).toHaveLength(1)
    })
  })
})

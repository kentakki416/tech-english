import { render, screen } from "@testing-library/react"

import MockOgImagePage from "@/app/mock/og-image/page"
import { LANDING_BOARD_SAMPLE_TILES, LANDING_BOARD_SAMPLE_UNIT } from "@/features/landing/landing-board-sample"

describe("MockOgImagePage", () => {
  describe("正常系", () => {
    it("ボードの見本は、ユニットの帯と説明を出さず、マスと次の 1 マスのカードを出す", () => {
      render(<MockOgImagePage />)

      expect(screen.queryByText(`ユニット ${LANDING_BOARD_SAMPLE_UNIT.order}`)).toBeNull()
      expect(screen.queryByText(LANDING_BOARD_SAMPLE_UNIT.title)).toBeNull()
      expect(screen.queryByText(/ホームのボードの見本/)).toBeNull()
      const [currentTile] = LANDING_BOARD_SAMPLE_TILES.filter(tile => tile.state === "current")
      expect(screen.getByText(currentTile.title)).toBeTruthy()
    })
  })
})

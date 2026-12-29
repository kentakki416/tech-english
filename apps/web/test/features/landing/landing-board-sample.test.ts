import {
  calculateLandingBoardLayout,
  LANDING_BOARD_SAMPLE_TILES,
  LANDING_BOARD_SAMPLE_UNIT,
  LANDING_BOARD_WIDTH,
} from "@/features/landing/landing-board-sample"
import { PATH_LUMI_HEAD_HEIGHT, PATH_LUMI_SIZE, TILE_SPACING } from "@/features/path/path-layout"

const TILE_HALF_WIDTH = 39

describe("calculateLandingBoardLayout", () => {
  describe("正常系", () => {
    it("マスをホームのボードと同じ間隔で縦に並べ、隣り合うマスを点線で結ぶ", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)

      expect(layout.points).toHaveLength(LANDING_BOARD_SAMPLE_TILES.length)
      expect(layout.points[1].y - layout.points[0].y).toBe(TILE_SPACING)
      expect(layout.connectorPaths).toHaveLength(LANDING_BOARD_SAMPLE_TILES.length - 1)
    })

    it("どのマスも見本の幅の中に収まり、360px の画面でも横にはみ出さない", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)

      for (const point of layout.points) {
        expect(point.x - TILE_HALF_WIDTH).toBeGreaterThanOrEqual(0)
        expect(point.x + TILE_HALF_WIDTH).toBeLessThanOrEqual(LANDING_BOARD_WIDTH)
      }
      expect(LANDING_BOARD_WIDTH).toBeLessThanOrEqual(360 - 16 * 2)
    })

    it("ルミは現在地のマスの上に立ち、絵の上端は見本の上端より下にある", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)
      const currentPoint = layout.points[LANDING_BOARD_SAMPLE_TILES.findIndex(tile => tile.state === "current")]

      expect(layout.lumi.x + PATH_LUMI_SIZE / 2).toBe(currentPoint.x)
      expect(layout.lumi.y + PATH_LUMI_HEAD_HEIGHT).toBeLessThan(currentPoint.y)
      expect(layout.lumi.y).toBeGreaterThanOrEqual(0)
    })

    it("ルミが立つ点（床の光の輪の中心）は、ルミの絵の箱の横の中央の、上端から足までの高さの所にある", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)

      expect(layout.lumiStand).toEqual({ x: layout.lumi.x + PATH_LUMI_SIZE / 2, y: layout.lumi.y + PATH_LUMI_HEAD_HEIGHT })
    })

    it("次の 1 マスのカードは現在地のマスの左に、見本の幅の中に置く", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)
      const currentPoint = layout.points[LANDING_BOARD_SAMPLE_TILES.findIndex(tile => tile.state === "current")]

      expect(layout.nextCard.x).toBeGreaterThanOrEqual(0)
      expect(layout.nextCard.x + layout.nextCard.width).toBeLessThan(currentPoint.x - TILE_HALF_WIDTH)
    })

    it("最後のマスの厚みまで、見本の高さに収める", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)
      const lastPoint = layout.points[layout.points.length - 1]

      /**
       * マスの下半分（33px）と厚み（9px）
       */
      expect(lastPoint.y + 33 + 9).toBeLessThanOrEqual(layout.height)
    })

    it("終えたマスの数と現在地のマスの番号を、見本のマスの状態から数える", () => {
      const layout = calculateLandingBoardLayout(LANDING_BOARD_SAMPLE_TILES)

      expect(layout.completedTileCount).toBe(2)
      expect(layout.currentIndex).toBe(2)
      expect(LANDING_BOARD_SAMPLE_TILES.length).toBeLessThanOrEqual(LANDING_BOARD_SAMPLE_UNIT.tileCount)
    })
  })

  describe("異常系", () => {
    it("現在地のマスが無ければ、最初のマスにルミを立たせる", () => {
      const tiles = LANDING_BOARD_SAMPLE_TILES.map(tile => ({ ...tile, state: "completed" as const }))
      const layout = calculateLandingBoardLayout(tiles)

      expect(layout.currentIndex).toBe(0)
      expect(layout.lumi.x + PATH_LUMI_SIZE / 2).toBe(layout.points[0].x)
    })
  })
})

import type { LearningPathTile, PathTileIconName } from "@/features/path/path-labels"
import {
  buildConnectorPath,
  calculateSwing,
  PATH_LUMI_HEAD_HEIGHT,
  PATH_LUMI_SIZE,
  resolveLumiStand,
  resolveTileOffset,
  TILE_SPACING,
  type TilePoint,
} from "@/features/path/path-layout"

export type LandingBoardSampleTile = {
  icon: PathTileIconName
  key: string
  state: Extract<LearningPathTile["state"], "completed" | "current" | "upcoming">
  title: string
}

/**
 * ボードの見本の幅（px）。360px の画面の左右の余白 16px を除いた幅に収める
 */
export const LANDING_BOARD_WIDTH = 320

/**
 * 見本のユニット。文法の 1 章（受動態）を 1 つのユニットとして、ホームと同じ見た目で見せる
 */
export const LANDING_BOARD_SAMPLE_UNIT = {
  order: 1,
  tileCount: 5,
  title: "受動態",
} as const

/**
 * 見本のマス。ユニットの初めから、2 マスを終えて 3 マス目にいるところと、その次のマスまでを出す
 */
export const LANDING_BOARD_SAMPLE_TILES: readonly LandingBoardSampleTile[] = [
  { icon: "check", key: "basics", state: "completed", title: "受動態の基本" },
  { icon: "check", key: "tenses-and-modals", state: "completed", title: "時制と助動詞の付いた受動態" },
  { icon: "grammar", key: "by-and-phrases", state: "current", title: "by の有無と、受動態の決まった言い回し" },
  { icon: "practice", key: "practice", state: "upcoming", title: "練習：be 動詞を省いた受動態と、能動・受動の読み替え" },
]

/**
 * 最初のマスの中心までの高さ。ルミは最初のマスに立たないので、ホームのボードより詰める
 */
const PADDING_TOP = 48

const PADDING_BOTTOM = 56

const TILE_HALF_WIDTH = 39

/**
 * 次の 1 マスのカードの幅
 */
const NEXT_CARD_WIDTH = 150

/**
 * 現在地のマスの左端と、次の 1 マスのカードの右端の隙間
 */
const NEXT_CARD_GAP = 14

/**
 * 現在地のマスの中心から、次の 1 マスのカードの上端までの高さ
 */
const NEXT_CARD_RAISE = 52

export type LandingBoardLayout = {
  completedTileCount: number
  connectorPaths: string[]
  /**
   * 現在地のマスの番号（0 から）。現在地のマスが無ければ最初のマス
   */
  currentIndex: number
  height: number
  /**
   * ルミの絵の箱の左上
   */
  lumi: TilePoint
  /**
   * ルミが立つ点（足の位置）
   */
  lumiStand: TilePoint
  /**
   * 現在地のマスの左に置く、次の 1 マスのカードの左上と幅
   */
  nextCard: TilePoint & { width: number }
  points: TilePoint[]
}

/**
 * ボードの見本の並びを、ホームのボードと同じずれ・間隔・点線の形で求める。マスの中心・点線の path・見本の高さ・終えたマスの数と、
 * 現在地のマスの番号・そこに立つルミの足の位置と絵の箱・その左に置く次の 1 マスのカードの位置を返す
 */
export const calculateLandingBoardLayout = (tiles: readonly LandingBoardSampleTile[]): LandingBoardLayout => {
  const swing = calculateSwing(LANDING_BOARD_WIDTH)
  const offsets = tiles.map((_, tileIndex) => resolveTileOffset(tileIndex, 0))
  const points = offsets.map((offset, tileIndex) => ({
    x: Math.round(LANDING_BOARD_WIDTH / 2 + offset * swing),
    y: PADDING_TOP + tileIndex * TILE_SPACING,
  }))
  const currentIndex = Math.max(0, tiles.findIndex(tile => tile.state === "current"))
  const currentPoint = points[currentIndex]
  const stand = resolveLumiStand({ isReward: false, offset: offsets[currentIndex] })
  const lumiStand = { x: currentPoint.x + stand.x, y: currentPoint.y + stand.y }

  return {
    completedTileCount: tiles.filter(tile => tile.state === "completed").length,
    connectorPaths: points.slice(1).map((point, index) => buildConnectorPath(points[index], point)),
    currentIndex,
    height: PADDING_TOP + (tiles.length - 1) * TILE_SPACING + PADDING_BOTTOM,
    lumi: {
      x: lumiStand.x - PATH_LUMI_SIZE / 2,
      y: lumiStand.y - PATH_LUMI_HEAD_HEIGHT,
    },
    lumiStand,
    nextCard: {
      width: NEXT_CARD_WIDTH,
      x: currentPoint.x - TILE_HALF_WIDTH - NEXT_CARD_GAP - NEXT_CARD_WIDTH,
      y: currentPoint.y - NEXT_CARD_RAISE,
    },
    points,
  }
}

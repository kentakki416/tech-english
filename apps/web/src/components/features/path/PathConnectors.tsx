import type { LearningPathTile } from "@/features/path/path-labels"
import { buildConnectorPath, calculateTilePoints } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

/**
 * ホタルが飛んだ跡のような点線（長さ 0 の線を丸い端で点にする）。回路の模様に見える直線と折れ線は使わない
 */
const CONNECTOR_BASE_CLASS = defineClassNames("fill-none [stroke-dasharray:0_13] [stroke-linecap:round]")

export const CONNECTOR_DONE_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-primary stroke-7 drop-shadow-[0_0_4px_var(--color-primary)]`)

export const CONNECTOR_TODO_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-line-strong stroke-5`)

/**
 * 光る点線を手前から見せるマスク（pathLength を 1 にし、stroke-dashoffset を 1 から 0 にすると手前から現れる）。
 * マスクは輝度で効くので白で描く（見える色ではない）。線の端を丸くすると、隠しているときに始点に丸が 1 つ見えるので切る
 */
const CONNECTOR_REVEAL_CLASS = defineClassNames("fill-none stroke-16 [stroke-linecap:butt]")

/**
 * マスの key から、そのマスから出る光る点線のマスクの id を作る。id に使えない文字は - に替える
 */
const buildMaskId = (tileKey: string): string => `path-reveal-${tileKey.replace(/[^a-zA-Z0-9_-]/g, "-")}`

/**
 * ユニットの中の隣り合うマスを結ぶ点線を描く。灰色の点線の上に光る点線を重ね、前のマスが完了なら光る点線を見せる
 */
export function PathConnectors({
  boardWidth,
  completedTileKeys,
  tiles,
  unitIndex,
}: {
  boardWidth: number
  completedTileKeys: ReadonlySet<string>
  tiles: LearningPathTile[]
  unitIndex: number
}) {
  const tilePoints = calculateTilePoints({ boardWidth, tileCount: tiles.length, unitIndex })

  return (
    /**
     * 飾りで場所を取らない（absolute）ので、幅を測ってから重ねてもずれない
     */
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {tilePoints.slice(1).map((point, index) => {
        const fromTileKey = tiles[index].key
        const maskId = buildMaskId(fromTileKey)
        const d = buildConnectorPath(tilePoints[index], point)
        return (
          <g key={fromTileKey}>
            <mask id={maskId} maskUnits="userSpaceOnUse">
              <path
                className={CONNECTOR_REVEAL_CLASS}
                d={d}
                data-connector-reveal={fromTileKey}
                pathLength={1}
                stroke="white"
                strokeDasharray="1 1"
                strokeDashoffset={completedTileKeys.has(fromTileKey) ? 0 : 1}
              />
            </mask>
            <path className={CONNECTOR_TODO_CLASS} d={d} />
            <path className={CONNECTOR_DONE_CLASS} d={d} mask={`url(#${maskId})`} />
          </g>
        )
      })}
    </svg>
  )
}

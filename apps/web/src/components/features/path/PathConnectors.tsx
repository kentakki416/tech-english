import type { LearningPathTile } from "@/features/path/path-labels"
import { buildConnectorPath, calculateTilePoints } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

/**
 * ホタルが飛んだ跡のような点線（長さ 0 の線を丸い端で点にする）。回路の模様に見える直線と折れ線は使わない
 */
const CONNECTOR_BASE_CLASS = defineClassNames("fill-none [stroke-dasharray:0_13] [stroke-linecap:round]")

const CONNECTOR_DONE_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-primary stroke-7 drop-shadow-[0_0_4px_var(--color-primary)]`)

const CONNECTOR_TODO_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-line-strong stroke-5`)

/**
 * 飾りで場所を取らない（absolute）ので、幅を測ってから重ねてもずれない
 */
export function PathConnectors({
  boardWidth,
  tiles,
  unitIndex,
}: {
  boardWidth: number
  tiles: LearningPathTile[]
  unitIndex: number
}) {
  const points = calculateTilePoints({ boardWidth, tileCount: tiles.length, unitIndex })

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {points.slice(1).map((point, index) => (
        <path
          key={tiles[index + 1].key}
          className={tiles[index].state === "completed" ? CONNECTOR_DONE_CLASS : CONNECTOR_TODO_CLASS}
          d={buildConnectorPath(points[index], point)}
        />
      ))}
    </svg>
  )
}

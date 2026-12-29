import type { LearningPathTile } from "@/features/path/path-labels"
import { buildConnectorPath, calculateTilePoints } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

/**
 * ホタルが飛んだ跡のような点線（長さ 0 の線を丸い端で点にする）。回路の模様に見える直線と折れ線は使わない
 */
const CONNECTOR_BASE_CLASS = defineClassNames("fill-none [stroke-dasharray:0_13] [stroke-linecap:round]")

const CONNECTOR_DONE_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-primary stroke-7`)

const CONNECTOR_TODO_CLASS = defineClassNames(`${CONNECTOR_BASE_CLASS} stroke-line-strong stroke-5`)

/**
 * 点線の下の、床に彫った溝の線。強制カラーでは溝と光を隠し、点線だけにする
 */
const GROOVE_BASE_CLASS = defineClassNames("fill-none [stroke-linecap:round] forced-colors:hidden")

/**
 * 光は上から当たるので、溝の下の縁が光り、上の壁が陰になる（進みのバーの溝 ENGRAVED_CLASS と同じ向き）
 */
const GROOVE_EDGE_LIGHT_CLASS = defineClassNames(`${GROOVE_BASE_CLASS} stroke-[rgb(255_255_255/0.06)] stroke-14`)

const GROOVE_CLASS = defineClassNames(`${GROOVE_BASE_CLASS} stroke-[rgb(0_0_0/0.42)] stroke-14`)

const GROOVE_WALL_SHADOW_CLASS = defineClassNames(`${GROOVE_BASE_CLASS} stroke-[rgb(0_0_0/0.35)] stroke-8`)

/**
 * 済んだ区間の溝に満ちた光
 */
const GROOVE_LIGHT_CLASS = defineClassNames(`${GROOVE_BASE_CLASS} stroke-primary/30 stroke-12`)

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
 * つなぎの線（d）を、床に彫った溝と溝の中の灰色の点線で描き、isLit なら済んだ区間の光（溝に満ちた光と光る点線）を重ねる。
 * litMask（url(#…)）を渡すと、済んだ区間の光はそのマスクで見せる範囲だけに出す
 */
export function PathConnectorGroove({ d, isLit, litMask }: { d: string, isLit: boolean, litMask?: string }) {
  return (
    <>
      <path className={GROOVE_EDGE_LIGHT_CLASS} d={d} transform="translate(0 1.5)" />
      <path className={GROOVE_CLASS} d={d} />
      <path className={GROOVE_WALL_SHADOW_CLASS} d={d} transform="translate(0 -2)" />
      <path className={CONNECTOR_TODO_CLASS} d={d} />
      {isLit && (
        <>
          <path className={GROOVE_LIGHT_CLASS} d={d} mask={litMask} />
          <path className={CONNECTOR_DONE_CLASS} d={d} mask={litMask} />
        </>
      )}
    </>
  )
}

/**
 * ユニットの中の隣り合うマスを結ぶ溝と点線を描く。済んだ区間の光は前のマスが完了なら見せる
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
            <PathConnectorGroove isLit d={d} litMask={`url(#${maskId})`} />
          </g>
        )
      })}
    </svg>
  )
}

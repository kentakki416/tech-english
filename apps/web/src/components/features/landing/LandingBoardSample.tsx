import { PathConnectorGroove } from "@/components/features/path/PathConnectors"
import { PathFloorGlow } from "@/components/features/path/PathFloorGlow"
import { TILE_DEPTH_CLASS, TILE_SIZE_CLASS, TILE_STATE_CLASS } from "@/components/features/path/PathTile"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { UNIT_BAND_CLASS, UNIT_BAND_RESTING_CLASS } from "@/components/features/path/PathUnitHeader"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { SLAB_SURFACE_CLASS } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import {
  calculateLandingBoardLayout,
  LANDING_BOARD_SAMPLE_TILES,
  LANDING_BOARD_SAMPLE_UNIT,
  LANDING_BOARD_WIDTH,
} from "@/features/landing/landing-board-sample"
import { buildNextCardEyebrow } from "@/features/path/path-labels"
import { PATH_LUMI_HEAD_HEIGHT, PATH_LUMI_SIZE } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

const CAPTION_ID = "landing-board-caption"

/**
 * ホームの帯とカードの小見出しは数字の書体（Rubik）だが、ここでは UI の書体にする。この小見出しのためだけに書体のファイルを 1 つ増やし、最初の描画を遅らせないため
 */
const EYEBROW_CLASS = defineClassNames("text-xs leading-none font-bold tracking-[0.08em] text-select tabular-nums")

/**
 * ホームの次の 1 マスのカード（Panel の slab）を小さく写す。Panel の内側の余白では見本のカードの幅に収まらないので、余白を除いた札の面のクラスに小さい余白を足す。
 * 三角はカードの右の縁から、現在地のマスの中心の高さを指す
 */
const NEXT_CARD_CLASS = defineClassNames(`${SLAB_SURFACE_CLASS} absolute z-20 p-3 after:absolute after:top-[45px] after:right-[-7.5px] after:size-3.5 after:rotate-45 after:border-t after:border-r after:border-line after:bg-surface after:content-['']`)

type LandingBoardSampleProps = {
  isBoardOnly?: boolean
}

/**
 * ホームのボードの見本（文法の 1 章のユニットの帯・マス・溝と点線・現在地のルミと足元の光の輪・次の 1 マスのカード）を、押せない絵として出し、下に説明を添える。
 * isBoardOnly なら、ユニットの帯と下の説明を出さない
 */
export function LandingBoardSample({ isBoardOnly = false }: LandingBoardSampleProps) {
  const unit = LANDING_BOARD_SAMPLE_UNIT
  const tiles = LANDING_BOARD_SAMPLE_TILES
  const layout = calculateLandingBoardLayout(tiles)

  return (
    <figure aria-labelledby={isBoardOnly ? undefined : CAPTION_ID}>
      {/**
        * 見本の中身は押せず、意味は下の説明で伝えるので、読み上げない飾りにする。
        * マスの位置は 320px の幅で決めてあり、左右の余白を含めると幅が 352px 要るので、360px より狭い画面では全体を 3/4 に縮めて描く
        */}
      <div aria-hidden className="mx-auto max-w-full max-[360px]:[zoom:0.75]" style={{ width: LANDING_BOARD_WIDTH }}>
        {!isBoardOnly && (
          <div className={`${UNIT_BAND_CLASS} ${UNIT_BAND_RESTING_CLASS}`}>
            <p className={EYEBROW_CLASS}>ユニット {unit.order}</p>
            <p className="text-[17px] leading-snug font-bold text-fg">{unit.title}</p>
            <div className="flex items-center gap-2.5 text-xs text-fg-muted">
              <ProgressBar className="flex-1" label={`ユニット ${unit.order} の進み具合`} size="sm" value={layout.completedTileCount / unit.tileCount} />
              <span className="tabular-nums">{layout.completedTileCount} / {unit.tileCount}</span>
            </div>
          </div>
        )}
        <div className="relative mt-4" style={{ height: layout.height }}>
          {/**
            * 見本は画面の端まで届かず、光の輪が見本の端で切れた線が見えるので、端に向けて薄めて消す
            */}
          <div className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,transparent,#000_48px,#000_calc(100%-48px),transparent)]">
            <PathFloorGlow left={layout.lumiStand.x} top={layout.lumiStand.y} />
          </div>
          <svg className="pointer-events-none absolute inset-0 size-full overflow-visible">
            {layout.connectorPaths.map((d, index) => (
              <PathConnectorGroove key={tiles[index].key} d={d} isLit={tiles[index].state === "completed"} />
            ))}
          </svg>
          {tiles.map((tile, index) => (
            <span
              key={tile.key}
              className={`absolute grid place-items-center rounded-tile ${TILE_SIZE_CLASS} ${TILE_DEPTH_CLASS} ${TILE_STATE_CLASS[tile.state]}`}
              style={{ left: layout.points[index].x, top: layout.points[index].y }}
            >
              <PathTileIcon className={tile.state === "current" ? "-translate-y-1" : ""} name={tile.icon} />
            </span>
          ))}
          <div className={NEXT_CARD_CLASS} style={{ left: layout.nextCard.x, top: layout.nextCard.y, width: layout.nextCard.width }}>
            <p className={EYEBROW_CLASS}>
              {buildNextCardEyebrow({ isPathCompleted: false, tileCount: unit.tileCount, tileIndex: layout.currentIndex, unitOrder: unit.order })}
            </p>
            <p className="mt-1.5 text-sm leading-snug font-bold text-fg [word-break:auto-phrase]">{tiles[layout.currentIndex].title}</p>
          </div>
          <div className="absolute z-10" style={{ height: PATH_LUMI_SIZE, left: layout.lumi.x, top: layout.lumi.y, width: PATH_LUMI_SIZE }}>
            <span className="absolute mt-[-4.5px] -ml-5 h-[9px] w-10 rounded-full bg-lumi-shadow blur-[2.5px]" style={{ left: PATH_LUMI_SIZE / 2, top: PATH_LUMI_HEAD_HEIGHT + 2 }} />
            <MotionSettingLumi className="absolute inset-0" pose="idle" size={PATH_LUMI_SIZE} />
          </div>
        </div>
      </div>
      {!isBoardOnly && (
        <figcaption className="mx-auto mt-2 max-w-sm text-center text-xs leading-relaxed text-fg-muted" id={CAPTION_ID}>
          ホームのボードの見本。文法の 1 章が 1 つのユニットで、マスを終えてホームに戻ると、ルミが次のマスへジャンプします。
        </figcaption>
      )}
    </figure>
  )
}

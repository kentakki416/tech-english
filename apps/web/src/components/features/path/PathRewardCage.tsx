import { FIREFLY_CAGE_BASE_RATIO, FIREFLY_CAGE_MOUTH_RATIO, FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { LightBurst } from "@/components/features/path/LightBurst"
import { buildTileLeft, resolveCagePoint } from "@/features/path/path-layout"

const CAGE_HEIGHT = 52

/**
 * 籠が開き始めて（屋根が外れて）から、口から光の粒を出す
 */
const CAGE_BURST_DELAY_MS = 200

const CAGE_BURST_SCALE = 0.6

/**
 * 報酬のマスの外側の奥に、state の開き具合の蛍籠を置く。isBursting になると、籠の口から光の粒を飛ばす（光の粒もルミの後ろを通る）
 */
export function PathRewardCage({
  isBursting,
  offset,
  state,
  top,
}: {
  isBursting: boolean
  offset: number
  state: FireflyCageState
  top: number
}) {
  const cagePoint = resolveCagePoint(offset)

  return (
    /**
     * 台の底を置き場所に合わせるため、台の底の高さの分だけ上げる。ルミ（z-10）より奥に描く。
     * 開く間は屋根と光の柱が枠の上にはみ出すので、包む要素で切らない
     */
    <div
      aria-hidden
      className="pointer-events-none absolute z-5 -translate-x-1/2"
      style={{ left: `calc(${buildTileLeft(offset)} + ${cagePoint.x}px)`, top: top + cagePoint.y - CAGE_HEIGHT * FIREFLY_CAGE_BASE_RATIO }}
    >
      <FireflyCage className="block h-[52px] w-auto" state={state} />
      <span className="absolute left-1/2" style={{ top: CAGE_HEIGHT * FIREFLY_CAGE_MOUTH_RATIO }}>
        <LightBurst delayMs={CAGE_BURST_DELAY_MS} isPlaying={isBursting} scale={CAGE_BURST_SCALE} />
      </span>
    </div>
  )
}

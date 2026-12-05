import { FIREFLY_CAGE_BASE_RATIO, FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"
import { buildTileLeft, resolveCagePoint } from "@/features/path/path-layout"

const CAGE_HEIGHT = 52

/**
 * 報酬のマスの外側の奥に籠を置く。台の底を置き場所に合わせるため、台の底の高さの分だけ上げる。ルミ（z-10）より奥に描く
 */
export function PathRewardCage({ offset, state, top }: { offset: number, state: FireflyCageState, top: number }) {
  const point = resolveCagePoint(offset)

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-5 -translate-x-1/2"
      style={{ left: `calc(${buildTileLeft(offset)} + ${point.x}px)`, top: top + point.y - CAGE_HEIGHT * FIREFLY_CAGE_BASE_RATIO }}
    >
      <FireflyCage className="block h-[52px] w-auto" state={state} />
    </div>
  )
}

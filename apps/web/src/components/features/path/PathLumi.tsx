import { Lumi } from "@/components/ui/Lumi"
import type { LumiPose } from "@/components/ui/lumi-poses"
import { buildTileLeft, PATH_LUMI_HEAD_HEIGHT, PATH_LUMI_SIZE, type TilePoint } from "@/features/path/path-layout"

/**
 * 現在地のマスに立つルミと影。情報はマスの読み上げのラベルで伝えるので飾りにする。
 * ジャンプの演出が別々に動かせるよう、影・動かす箱・跳ねる箱・つぶれる箱を入れ子にする（つぶれる支点は接地の基準 208 / 240）
 */
export function PathLumi({
  offset,
  pose,
  stand,
  top,
}: {
  offset: number
  pose: LumiPose
  stand: TilePoint
  top: number
}) {
  return (
    <div aria-hidden className="pointer-events-none absolute z-10" style={{ left: `calc(${buildTileLeft(offset)} + ${stand.x}px)`, top: top + stand.y }}>
      <span className="absolute top-0.5 mt-[-4.5px] -ml-5 h-[9px] w-10 rounded-full bg-lumi-shadow blur-[2.5px]" data-lumi-part="shadow" />
      <div
        className="absolute"
        data-lumi-part="mover"
        style={{ height: PATH_LUMI_SIZE, marginLeft: -PATH_LUMI_SIZE / 2, marginTop: -PATH_LUMI_HEAD_HEIGHT, width: PATH_LUMI_SIZE }}
      >
        <div className="size-full" data-lumi-part="hop">
          <div className="size-full origin-[50%_86.67%]" data-lumi-part="squash">
            {/**
              * 現在地はファーストビューにあり、ボードの中で一番大きい絵になるので、遅らせずに読む
              */}
            <Lumi isEager pose={pose} size={PATH_LUMI_SIZE} />
          </div>
        </div>
      </div>
    </div>
  )
}

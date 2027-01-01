import { LUMI_SINK_WITH_TILE_CLASS } from "@/components/features/path/PathTile"
import type { LumiPose } from "@/components/ui/lumi-poses"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { buildLumiStandLeft, PATH_LUMI_HEAD_HEIGHT, PATH_LUMI_SIZE, type TilePoint } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

const SQUASH_STYLE = { transformOrigin: `50% ${PATH_LUMI_HEAD_HEIGHT}px` }

/**
 * 絵の箱は、跳ぶ間の外でも合成の層に置く（will-change）。跳び終えて動きを外したときに絵の箱が合成の層から外れると、Chromium でその直後の 1 コマにルミの絵が描かれないことがある
 */
const POSE_BOX_CLASS = defineClassNames("absolute inset-0 will-change-transform")

/**
 * 絵（img）を読み終えた知らせを受け取り、何もしない
 */
const ignoreImageLoad = () => undefined

/**
 * 現在地のマスに立つルミと影を、読み上げない飾りとして出す。動かす箱（影を含む）・跳ねる箱・つぶれる箱（足元を支点）を入れ子にし、いちばん内側に今の絵（pose）を置く。
 * その上に、替える前の絵（fadingPose）と、hasJumpPose のときは jump の絵（ふだんは不透明度 0）を重ね、preloadPoses（演出の途中で替える絵）は隠して先に読む
 */
export function PathLumi({
  fadingPose,
  hasJumpPose,
  offset,
  pose,
  preloadPoses,
  stand,
  top,
}: {
  fadingPose: LumiPose | null
  hasJumpPose: boolean
  offset: number
  pose: LumiPose
  preloadPoses: readonly LumiPose[]
  stand: TilePoint
  top: number
}) {
  return (
    // 情報はマスの読み上げのラベルで伝えるので、飾りにする
    <div aria-hidden className={`pointer-events-none absolute z-10 ${LUMI_SINK_WITH_TILE_CLASS}`} data-lumi-part="layer" style={{ left: buildLumiStandLeft(offset, stand.x), top: top + stand.y }}>
      {/* ジャンプの演出が部品を別々に動かせるよう、箱を入れ子にする */}
      <div
        className="absolute"
        data-lumi-part="mover"
        style={{ height: PATH_LUMI_SIZE, marginLeft: -PATH_LUMI_SIZE / 2, marginTop: -PATH_LUMI_HEAD_HEIGHT, width: PATH_LUMI_SIZE }}
      >
        <span
          className="absolute mt-[-4.5px] -ml-5 h-[9px] w-10 rounded-full bg-lumi-shadow blur-[2.5px]"
          data-lumi-part="shadow"
          style={{ left: PATH_LUMI_SIZE / 2, top: PATH_LUMI_HEAD_HEIGHT + 2 }}
        />
        <div className="absolute inset-0" data-lumi-part="hop">
          <div className="absolute inset-0" data-lumi-part="squash" style={SQUASH_STYLE}>
            {/* 現在地はファーストビューにあり、ボードの中で一番大きい絵になるので、遅らせずに読む */}
            <span className={POSE_BOX_CLASS} data-lumi-part="idle">
              <MotionSettingLumi isEager pose={pose} size={PATH_LUMI_SIZE} />
            </span>
            {fadingPose && (
              <span className={POSE_BOX_CLASS} data-lumi-part="fading">
                <MotionSettingLumi isEager pose={fadingPose} size={PATH_LUMI_SIZE} />
              </span>
            )}
            {/*
              * 隠して先に読む絵（jump の絵と preloadPoses）は、onLoad を渡して React に読み終わりを待たせない。ホームの ViewTransition の中で img を足す描き直しの優先度が低いと
              * （頁を直接開いた後、ハイドレーションの effect から足すとき）、React は頁を読み込み中の骨組みに一度戻し（約 60ms）、頁が縮んで WebKit では現在地へ送った画面が上へ戻るため
              */}
            {hasJumpPose && (
              <span className={`${POSE_BOX_CLASS} opacity-0`} data-lumi-part="jump">
                <MotionSettingLumi isEager pose="jump" size={PATH_LUMI_SIZE} onLoad={ignoreImageLoad} />
              </span>
            )}
          </div>
        </div>
      </div>
      {preloadPoses.length > 0 && (
        <span hidden>
          {preloadPoses.map(preloadPose => <MotionSettingLumi key={preloadPose} isEager pose={preloadPose} size={PATH_LUMI_SIZE} onLoad={ignoreImageLoad} />)}
        </span>
      )}
    </div>
  )
}

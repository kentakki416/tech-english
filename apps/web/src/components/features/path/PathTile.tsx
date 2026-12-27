import Link from "next/link"

import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { DEEP_PRESSABLE_CLASS, FACE_LIGHT_CLASS } from "@/components/ui/pressable-class-name"
import type { LearningPathTile, PathTileIconName } from "@/features/path/path-labels"
import { buildTileLeft, type CageSide, resolveCageSide, resolveLumiStand } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

export const TILE_SIZE_CLASS = defineClassNames("mt-[-33px] ml-[-39px] h-[66px] w-[78px]")

const REWARD_TILE_SIZE_CLASS = defineClassNames("-mt-10 -ml-12 h-20 w-24")

const REWARD_DONE_BADGE_CLASS = defineClassNames("absolute bottom-2.5 grid size-[18px] place-items-center rounded-full bg-primary text-[11px] font-black text-on-primary ring-2 ring-on-primary")

/**
 * 未到達のマスと同じ地の、鍵と取り残しのマスの角の印。色だけで見分けないよう、中の形も変える（鍵は Pro の色の錠前、取り残しは現在地と同じ色の、押せば始められる三角）
 */
const CORNER_BADGE_CLASS = defineClassNames("absolute -top-1.5 grid size-6 place-items-center rounded-full ring-2 ring-canvas")

const CORNER_BADGE_COLOR_CLASS: Record<"locked" | "stranded", string> = defineClassNames({
  locked: "bg-select text-on-select",
  stranded: "bg-primary text-on-primary",
})

/**
 * 籠の側の下の角に置く。籠はマスの上、ルミは内側に立つので、ここはどの状態でも空いている（右上に置くと、全部の章を終えたときにルミか籠に隠れる）
 */
const REWARD_DONE_BADGE_SIDE_CLASS: Record<CageSide, string> = defineClassNames({
  left: "left-2.5",
  right: "right-2.5",
})

/**
 * マスの厚み（12px の壁）と、足元の床に落ちる楕円の影（after）。厚みの色（--wall）と面の光はマスの状態ごとの TILE_STATE_CLASS が置く。
 * 影はマスの面の外に描くので、押せる範囲に入れない。マスの後ろ（負の z-index）に置くと、body の重なりの文脈で背景の絵（app-backdrop）の下に隠れるので、
 * マスより前に描く（楕円の上の縁は透明なので、壁の下端に重なっても見えない）。
 * 強制カラー（forced-colors）では面の色と影が消えるので、枠でマスの形を出す
 */
export const TILE_DEPTH_CLASS = defineClassNames("shadow-pressable [--depth:12px] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-[-26px] after:h-4 after:rounded-full after:bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] forced-colors:border-2 forced-colors:border-[ButtonText]")

/**
 * ルミが立つマス（data-has-lumi）を押している間、ルミの層もマスと同じ時間と曲線で 12px（マスの厚みの --depth と同じ）沈める。マスと同じ親の直下にある要素にだけ効く
 */
export const LUMI_SINK_WITH_TILE_CLASS = defineClassNames("transition-[translate] duration-[180ms] ease-back motion-reduce:transition-none [:has(>[data-has-lumi]:active)>&]:translate-y-[12px] [:has(>[data-has-lumi]:active)>&]:duration-[80ms] [:has(>[data-has-lumi]:active)>&]:ease-out")

/**
 * 押してマスが沈んでも、床の影は床に残す（影をマスと同じ時間と曲線で逆向きに動かし、打ち消す）
 */
const TILE_FLOOR_SHADOW_PRESS_CLASS = defineClassNames("after:transition-[translate] after:duration-[180ms] after:ease-back active:after:-translate-y-(--depth) active:after:duration-[80ms] active:after:ease-out motion-reduce:after:transition-none")

/**
 * マスの面と壁を覆う押せる範囲。押してマスが沈んでも、床の影と同じく逆向きに動かして元の場所に残す（押した点がマスから外れると、離しても click が届かないため）
 */
const TILE_HIT_AREA_CLASS = defineClassNames("absolute inset-x-0 top-0 -bottom-(--depth) rounded-[inherit] transition-[translate] duration-[180ms] ease-back [:active>&]:-translate-y-(--depth) [:active>&]:duration-[80ms] [:active>&]:ease-out motion-reduce:transition-none")

/**
 * 押せるマスの立体と押す動きと、キーボードで選んだときの枠。押すと厚みの分だけ沈み、離すと少し行き過ぎて戻る
 */
export const TILE_PRESSABLE_CLASS = defineClassNames(`${TILE_DEPTH_CLASS} ${DEEP_PRESSABLE_CLASS} ${TILE_FLOOR_SHADOW_PRESS_CLASS} focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-focus`)

const TILE_BASE_CLASS = defineClassNames(`absolute grid place-items-center rounded-tile ${TILE_PRESSABLE_CLASS}`)

const TILE_GLOW_CLASS = defineClassNames("before:absolute before:inset-0 before:rounded-[inherit] before:shadow-glow-primary")

/**
 * 取り残し（現在地より前のまだのマス）は未到達と同じ地で、押せば開くことをアイコンの色（現在地と同じ）と角の印で見分ける。
 * 未到達・鍵・取り残しのマスは次の 1 マスのカード（z-20）に隠れることがあるので、キーボードで選んだときはカードより前に出す。
 * 完了と現在地のマスはルミ（z-10）が乗るので上げない。現在地の輪は、下に 3px の厚みを付けて床から立って見せる
 */
export const TILE_STATE_CLASS: Record<LearningPathTile["state"], string> = defineClassNames({
  completed: `${FACE_LIGHT_CLASS.bright} ${TILE_GLOW_CLASS} bg-primary text-on-primary [--wall:var(--color-primary-deep)]`,
  current: `${FACE_LIGHT_CLASS.dark} bg-tile-current-top text-primary [--wall:var(--color-tile-current-wall)] before:absolute before:inset-[-9px] before:rounded-[30px] before:shadow-[0_0_0_3px_var(--color-primary),0_3px_0_3px_var(--color-primary-deep)] motion-safe:before:animate-ring-pulse forced-colors:before:border-[3px] forced-colors:before:border-[Highlight]`,
  locked: `${FACE_LIGHT_CLASS.dark} bg-tile-locked-top text-fg-faint [--wall:var(--color-tile-locked-wall)] focus-visible:z-30`,
  stranded: `${FACE_LIGHT_CLASS.dark} bg-tile-locked-top text-primary [--wall:var(--color-tile-locked-wall)] focus-visible:z-30`,
  upcoming: `${FACE_LIGHT_CLASS.dark} bg-tile-locked-top text-fg-faint [--wall:var(--color-tile-locked-wall)] focus-visible:z-30`,
})

/**
 * ジャンプの踏み切りから着地まで、現在地だったマスを塗っている間の見た目。上面は塗りの層が足元から黄緑にし、壁と文字は先に完了の色にする（現在地の輪は消す）
 */
const TILE_LIGHTING_CLASS = defineClassNames(`${FACE_LIGHT_CLASS.dark} ${TILE_GLOW_CLASS} bg-tile-current-top text-on-primary [--wall:var(--color-primary-deep)]`)

/**
 * 足元から塗り替わる動きのための層（clip-path の円を広げて塗る）。塗り終えた形が完了のマスの面と同じになるよう、同じ面の光を重ねる。ふだんは隠しておく
 */
const TILE_LIGHT_CLASS = defineClassNames(`${FACE_LIGHT_CLASS.bright} pointer-events-none absolute inset-0 rounded-[inherit] bg-primary [clip-path:circle(0%_at_50%_62%)]`)

type PathTileProps = {
  ariaLabel: string
  hasLumi: boolean
  /**
   * null なら押しても開かないマス（未到達・鍵）。何も起きないボタンにせず、押すと理由を出す
   */
  href: string | null
  icon: PathTileIconName
  isLighting: boolean
  isReward: boolean
  offset: number
  state: LearningPathTile["state"]
  tileKey: string
  top: number
  onUnavailablePress: () => void
}

/**
 * ボードの 1 マスを、状態（完了・現在地・未到達・鍵・取り残し）の見た目とアイコンで出す。href があればその画面へのリンクにし、
 * 無ければ押すと onUnavailablePress を呼ぶボタンにする。完了した報酬のマスには ✓ を、鍵と取り残しのマスには角の印を付ける
 */
export function PathTile({ ariaLabel, hasLumi, href, icon, isLighting, isReward, offset, state, tileKey, top, onUnavailablePress }: PathTileProps) {
  const className = `${TILE_BASE_CLASS} ${isReward ? REWARD_TILE_SIZE_CLASS : TILE_SIZE_CLASS} ${isLighting ? TILE_LIGHTING_CLASS : TILE_STATE_CLASS[state]}`
  const style = { left: buildTileLeft(offset), top }
  const stand = resolveLumiStand({ isReward, offset })
  const cageSide = resolveCageSide(offset)
  /**
   * ルミの足のずれと籠の側は、ジャンプの演出が跳ぶ距離を測れるように data 属性にも書く
   */
  const dataProps = {
    "data-cage-side": isReward ? cageSide : undefined,
    "data-has-lumi": hasLumi || undefined,
    "data-lumi-stand-x": stand.x,
    "data-lumi-stand-y": stand.y,
    "data-tile-key": tileKey,
    "data-tile-state": state,
  }
  const tileContent = (
    <>
      <span aria-hidden className={TILE_HIT_AREA_CLASS} />
      <span aria-hidden className={TILE_LIGHT_CLASS} data-tile-part="light" />
      <PathTileIcon className={state === "current" && !isLighting ? "-translate-y-1" : ""} name={icon} />
      {isReward && state === "completed" && <span aria-hidden className={`${REWARD_DONE_BADGE_CLASS} ${REWARD_DONE_BADGE_SIDE_CLASS[cageSide]}`}>✓</span>}
      {(state === "locked" || state === "stranded") && (
        /**
          * 報酬のマスは右上に籠が載るとき印が隠れるので、そのときだけ左上に置く
          */
        <span aria-hidden className={`${CORNER_BADGE_CLASS} ${CORNER_BADGE_COLOR_CLASS[state]} ${isReward && cageSide === "right" ? "-left-1.5" : "-right-1.5"}`} data-tile-badge={state}>
          {state === "locked"
            ? <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><rect height="10" rx="2" width="14" x="5" y="11" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            : <svg className="size-3" fill="currentColor" viewBox="0 0 24 24"><path d="M8.5 5.5v13l10-6.5z" /></svg>}
        </span>
      )}
    </>
  )

  if (href === null) {
    return (
      <button aria-label={ariaLabel} className={className} style={style} type="button" onClick={onUnavailablePress} {...dataProps}>
        {tileContent}
      </button>
    )
  }

  return (
    <Link aria-label={ariaLabel} className={className} href={href} style={style} {...dataProps}>
      {tileContent}
    </Link>
  )
}

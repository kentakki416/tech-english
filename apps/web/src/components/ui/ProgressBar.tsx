import type { ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"

import { CompletionSparks } from "./CompletionSparks"
import { FACE_LIGHT_CLASS } from "./pressable-class-name"
import { convertProgressToPercent } from "./progress-percent"

type ProgressBarSize = "lg" | "md" | "sm"

const TRACK_SIZE_CLASS: Record<ProgressBarSize, string> = defineClassNames({
  lg: "h-[18px]",
  md: "h-3.5",
  sm: "h-2",
})

/**
 * 板に彫り込んだ形。暗く彫り、下の縁にだけ細い光を入れる。溝と、右端の着く先の受け皿に使う。
 * 強制カラー（Windows のハイコントラスト）では影が消えるので、枠で輪郭を残す
 */
const ENGRAVED_CLASS = defineClassNames("bg-canvas shadow-[inset_0_3px_4px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.06)] forced-colors:border")

/**
 * 値の棒。面の光と下の縁の濃い黄緑で丸い管に見せ、先の端（after）を光らせる。溝と同じ長さの棒を左へずらして値の分だけ見せ、ずらす量（translate）を動かして伸ばす。
 * 強制カラーでは地の色が消えるので、選んだ物の色（Highlight）で塗る
 */
const FILL_CLASS = defineClassNames(`absolute inset-0 rounded-full bg-primary ${FACE_LIGHT_CLASS.bright} transition-[translate] duration-[600ms] ease-out-soft motion-reduce:transition-none after:absolute after:top-1/2 after:-translate-y-1/2 after:rounded-full after:bg-primary-bright after:shadow-glow-primary-sm forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none`)

/**
 * md 以上は棒の上に光の筋を入れ、つやのある管に見せる。sm は細すぎて筋が線にしか見えないので入れず、縁の光と陰も細くする
 */
const FILL_SIZE_CLASS: Record<ProgressBarSize, string> = defineClassNames({
  lg: "shadow-[inset_0_-3px_0_var(--color-primary-deep),inset_0_1.5px_0_var(--rim)] before:absolute before:inset-x-[7px] before:top-[3px] before:h-[3px] before:rounded-full before:bg-shine after:right-1 after:size-2.5",
  md: "shadow-[inset_0_-3px_0_var(--color-primary-deep),inset_0_1.5px_0_var(--rim)] before:absolute before:inset-x-[7px] before:top-[3px] before:h-[3px] before:rounded-full before:bg-shine after:right-[3px] after:size-2",
  sm: "shadow-[inset_0_-2px_0_var(--color-primary-deep),inset_0_1px_0_var(--rim)] after:right-0.5 after:size-1",
})

/**
 * 着く先の受け皿の大きさ。溝の太さの 2〜3 倍にする
 */
const GOAL_SIZE_CLASS: Record<ProgressBarSize, string> = defineClassNames({
  lg: "size-10",
  md: "size-8",
  sm: "size-6",
})

/**
 * 着いたときに受け皿の中心から光の粒を飛ばす距離。受け皿の縁の少し外に届く長さにする
 */
const GOAL_SPARK_DISTANCE: Record<ProgressBarSize, string> = {
  lg: "32px",
  md: "26px",
  sm: "20px",
}

/**
 * 着く先は押せないので立体にせず、溝と同じく彫り込んだ受け皿にする
 */
const GOAL_CLASS = defineClassNames(`relative grid shrink-0 place-items-center rounded-full ${ENGRAVED_CLASS}`)

/**
 * 受け皿を黄緑に灯す層（彫り込みの内側の影は残す）と、受け皿の中の印。着いたら層を出し、沈めていた印を戻す。
 * 値が変わって着いたときは、棒が端に着く頃（300ms）まで待ってから灯す（動きを減らす設定では待たずに切り替える）
 */
const GOAL_REVEAL_CLASS = defineClassNames("transition-opacity delay-300 duration-150 ease-out-soft motion-reduce:transition-none")

/**
 * 強制カラーでは地の色が消えるので、灯った層を選んだ物の色（Highlight）で塗る
 */
const GOAL_LIGHT_CLASS = defineClassNames(`absolute inset-0 rounded-full bg-primary shadow-[inset_0_3px_4px_rgb(0_0_0/0.3),0_1px_0_rgb(255_255_255/0.06)] ${GOAL_REVEAL_CLASS} before:absolute before:inset-0 before:-z-10 before:rounded-full before:shadow-glow-primary-sm forced-colors:bg-[Highlight] forced-colors:forced-color-adjust-none`)

/**
 * 印（svg）の大きさは受け皿に合わせてここで決め、呼ぶ側の印の大きさのクラスより優先する
 */
const GOAL_ICON_CLASS = defineClassNames(`relative size-[80%] ${GOAL_REVEAL_CLASS} [&>svg]:block [&>svg]:size-full`)

/**
 * 着くまでは印を沈めて「まだ」に見せる（線の印は文字の色を 60% にして灰色にする）。着いたら黄緑の上で読める暗い色にする
 */
const GOAL_ICON_STATE_CLASS: Record<"reached" | "waiting", string> = defineClassNames({
  reached: "text-on-primary",
  waiting: "text-fg opacity-60",
})

/**
 * 進みの棒を、value（0〜1）を百分率にした長さで描き、label を名前にした progressbar として読み上げる。値が変わると棒を動かして伸ばす（動きを減らす設定では動かさない）。
 * goal を渡すと、溝の右に着く先の受け皿を置き、value が 1 に届くと灯す
 */
export function ProgressBar({
  className = "",
  goal,
  label,
  size = "md",
  value,
}: {
  /**
   * 外側の余白（margin）・幅のクラスだけを渡す
   */
  className?: string
  goal?: {
    /**
     * 受け皿に入れる印（蛍籠・星など）。読み上げない
     */
    icon: ReactNode
    /**
     * 着いた瞬間（演出の間）だけ true にする。true の間に value が 1 に届いていれば、受け皿から光の粒を散らす（動きを減らす設定では出さない）
     */
    isBursting?: boolean
  }
  /**
   * 読み上げの名前（「今週の目標」など）
   */
  label: string
  size?: ProgressBarSize
  /**
   * 0〜1
   */
  value: number
}) {
  const percent = convertProgressToPercent(value)
  const track = (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={percent}
      className={`relative overflow-hidden rounded-full ${ENGRAVED_CLASS} ${TRACK_SIZE_CLASS[size]} ${goal ? "flex-1" : className}`}
      role="progressbar"
    >
      {/**
        * 値が 0 でも先の端の光が溝の左の端に漏れるので、0 のときは棒ごと見せない
        */}
      <span className={`${FILL_CLASS} ${FILL_SIZE_CLASS[size]} ${percent === 0 ? "opacity-0" : ""}`} style={{ translate: `${percent - 100}% 0` }} />
    </div>
  )
  if (!goal) return track

  const isReached = percent === 100
  return (
    /**
     * 灯った受け皿の光（before）を受け皿の後ろに描くため、ここで重なりの層を作る
     */
    <div className={`isolate flex items-center gap-1.5 ${className}`}>
      {track}
      <span aria-hidden className={`${GOAL_CLASS} ${GOAL_SIZE_CLASS[size]}`}>
        <span className={`${GOAL_LIGHT_CLASS} ${isReached ? "" : "opacity-0"}`} />
        <span className={`${GOAL_ICON_CLASS} ${GOAL_ICON_STATE_CLASS[isReached ? "reached" : "waiting"]}`}>{goal.icon}</span>
        {isReached && goal.isBursting && <CompletionSparks distance={GOAL_SPARK_DISTANCE[size]} size="sm" />}
      </span>
    </div>
  )
}

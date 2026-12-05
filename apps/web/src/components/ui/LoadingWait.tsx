import { defineClassNames } from "@/libs/class-names"

import { LightDots } from "./LightDots"
import { LoadingWaitAnnouncer } from "./LoadingWaitAnnouncer"
import { Lumi } from "./Lumi"

/**
 * lumi：ルミ（fly）と文。lights：明かりの点と文だけ（キャラクターを出さない画面）
 */
export type LoadingWaitVariant = "lights" | "lumi"

export const LOADING_WAIT_LUMI_SIZE = 96

/**
 * card：骨組みの上に札で重ねる。spot：ルミの場所（骨組みの丸）の上にそのまま出す
 */
export type LoadingWaitPlacement = "card" | "spot"

/**
 * center：重ねる場所の真ん中。top：重ねる場所の上端（ルミの場所の真上から出すとき）。upper：上から 28vh（本文の場所の上の方。ページ全体に重ねるとき）
 */
export type LoadingWaitPosition = "center" | "top" | "upper"

const POSITION_CLASS: Record<LoadingWaitPosition, string> = defineClassNames({
  center: "items-center",
  top: "items-start",
  upper: "items-start pt-[28vh]",
})

/**
 * 骨組みの上に、待ちが 1 秒を超えたときだけ出す待ちの表示。5 秒で文を替え、10 秒で「もう一度読み込む」を足す。
 * 出す・替える時刻は globals.css の animation-delay で決めるので、JS が読み込まれる前（初めて開いたとき）でも同じに動き、
 * 中身が来たら Suspense の fallback ごと消える（最短の表示時間を置かず、中身を遅らせない）。
 * 親は position: relative にする。骨組みの高さを変えないので、出ても中身の位置はずれない
 */
export function LoadingWait({
  className = "",
  label = "読み込んでいます",
  placement,
  position = "center",
  variant,
}: {
  className?: string
  label?: string
  placement: LoadingWaitPlacement
  position?: LoadingWaitPosition
  variant: LoadingWaitVariant
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 z-10 flex justify-center ${POSITION_CLASS[position]} ${className}`}>
      <div className={`loading-wait flex flex-col items-center ${placement === "card" ? "rounded-card bg-surface/95 px-5 py-4 shadow-float" : ""}`}>
        {variant === "lumi" && (
          <div aria-hidden className="loading-wait-float mb-2">
            <Lumi isEager pose="fly" size={LOADING_WAIT_LUMI_SIZE} />
          </div>
        )}
        <p aria-hidden className="flex items-center gap-2 text-sm text-fg-muted">
          <LightDots className="text-primary" />
          <span className="grid">
            <span className="loading-wait-text-first [grid-area:1/1]">{label}</span>
            <span className="loading-wait-text-slow [grid-area:1/1] whitespace-nowrap">時間がかかっています</span>
          </span>
        </p>
        <LoadingWaitAnnouncer />
        {/**
          * 今の URL を開き直すので、JS が読み込まれる前でも押せる
          */}
        <a className="loading-wait-reload pointer-events-auto inline-flex items-center px-3 text-sm font-semibold text-fg underline underline-offset-4 hover:text-primary" href="">
          もう一度読み込む
        </a>
      </div>
    </div>
  )
}

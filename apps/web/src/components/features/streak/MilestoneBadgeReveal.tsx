"use client"

import { type AnimationEvent, useState } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { PathTileIcon } from "@/components/features/path/PathTileIcon"
import { defineClassNames } from "@/libs/class-names"

import { MILESTONE_BADGE_FACE_CLASS, MilestoneBadge } from "./MilestoneBadge"

const EDGE_LAYER_COUNT = 8

/**
 * 光の粒を出す時刻（回り始めから）。最後の粒が消える時刻（80ms 遅れて 1 秒飛ぶので 1.76 秒）を、光の帯が横切り終わる 1.74 秒（回る 1.1 秒の後に 0.64 秒）にそろえ、
 * 全部の動きを 1.8 秒の前に終える
 */
const BURST_DELAY_MS = 680

/**
 * 表の数を出し始める時刻。回る動き（badge-spin）が最後に正面へ向き直る（-90deg を過ぎる）約 320ms より少し後にし、向き直る前の左右反転した数を見せない。
 * badge-spin のキーフレームか長さを変えたら合わせて直す
 */
const NUMBER_REVEAL_DELAY_MS = 350

/**
 * 止まった後に面を 1 回だけ横切る光の帯。帯は面の左の外に置いておき、動かさないとき（動きを減らす設定・最後の形）は見せない
 */
const SHINE_CLASS = defineClassNames("after:absolute after:inset-y-0 after:left-0 after:w-1/2 after:translate-x-[-120%] after:-skew-x-12 after:bg-white/35")

/**
 * コインの厚みの円の depth 枚目の置き方（奥へ depth px、下へ depth の 0.6 倍 px）を transform の値で返す
 */
const buildEdgeTransform = (depth: number): string => `translate3d(0, ${depth * 0.6}px, ${-depth}px)`

/**
 * 節目のバッジが、厚みのあるコインとして下から 2 回転して出て（星の面と側面の厚みが見える）、少し行き過ぎて正面で止まる。正面へ向き直った後に表の数が浮かび、
 * 光の帯が面を横切ってコインの後ろから光の粒が飛ぶ。止まった形は MilestoneBadge と同じ。isStill のときと動きを減らす設定では、回らずに止まった形で出し、光の帯と光の粒を出さない
 */
export function MilestoneBadgeReveal({ isStill = false, milestone }: { isStill?: boolean, milestone: number }) {
  const [hasSpun, setHasSpun] = useState(false)
  const isSpinning = !isStill && !hasSpun

  /**
   * 回る動き（badge-spin）が終わったら、厚みの円と裏の面を外す
   */
  const handleSpinEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === "badge-spin") setHasSpun(true)
  }

  return (
    <div className="relative grid size-32 place-items-center">
      <span aria-hidden className={`absolute -bottom-1 h-3.5 w-24 rounded-full bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)] ${isStill ? "" : "motion-safe:animate-badge-shadow"}`} />
      {/**
        * 光の粒はコインより先に置いてコインの後ろに描き、浮かんだばかりの数を隠さない。粒はコインの縁（中心から 56px）の外へ出たところから見えるので、
        * scale を 1 にして縁の外まで飛ばす
        */}
      <span className="absolute top-1/2 left-1/2">
        <LightBurst delayMs={BURST_DELAY_MS} isPlaying={!isStill} scale={1} />
      </span>
      {/**
        * 出てくるときの薄さはこの包みで付け、回る要素（transform-3d）の opacity は動かさない。
        * 包みはコインより大きくし、下から小さく出てくるコインを包みの中に収める（Playwright の WebKit では、薄さを付けた包みの外が切れて描かれた）。
        * 包みを relative にして、先に置いた光の粒（absolute）より上に重ねる
        */}
      <div className={`relative grid size-32 place-items-center perspective-[700px] ${isStill ? "" : "motion-safe:animate-badge-appear"}`}>
        <div className={`relative size-28 transform-3d ${isStill ? "" : "motion-safe:animate-badge-spin"}`} onAnimationEnd={handleSpinEnd}>
          {/**
            * 厚みと裏の面は回っている間だけ置き、止まった形に 3D の変形を残さない（3D を平らに描くブラウザでは、重ねた円が面の下からはみ出して見えるため）。
            * 厚みは濃い黄緑の円を 1px ずつ奥へ重ね、横を向いたときに側面が見えるようにする。奥ほど少し下にずらし、上から見下ろした厚みにする
            */}
          {isSpinning && (
            <>
              {Array.from({ length: EDGE_LAYER_COUNT }, (_, index) => (
                <span key={index} aria-hidden className="absolute inset-0 rounded-full bg-primary-deep motion-reduce:hidden" style={{ transform: buildEdgeTransform(index + 1) }} />
              ))}
              <span aria-hidden className={`absolute inset-0 ${MILESTONE_BADGE_FACE_CLASS} backface-hidden motion-reduce:hidden`} style={{ transform: `${buildEdgeTransform(EDGE_LAYER_COUNT + 1)} rotateY(180deg)` }}>
                <PathTileIcon className="size-10" name="star" />
              </span>
            </>
          )}
          {/**
            * 回っている間は表も星にし、数は正面へ向き直った後に重ねて出す。3D を平らに描くブラウザ（Playwright の WebKit）では backface-visibility が効かず、
            * 裏返った表が左右反転で見えるので、反転しても同じ形の星だけを見せる
            */}
          <span aria-hidden className={`absolute inset-0 ${MILESTONE_BADGE_FACE_CLASS} backface-hidden`}>
            <PathTileIcon className="size-10" name="star" />
            <span className={`absolute inset-0 ${isStill ? "" : "motion-safe:animate-badge-appear"}`} style={{ animationDelay: `${NUMBER_REVEAL_DELAY_MS}ms` }}>
              <MilestoneBadge className={`relative size-full ${SHINE_CLASS} ${isStill ? "" : "motion-safe:after:animate-badge-shine"}`} milestone={milestone} />
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

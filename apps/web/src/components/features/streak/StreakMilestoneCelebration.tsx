"use client"

import { useEffect, useEffectEvent } from "react"
import { createPortal } from "react-dom"

import { LightBurst } from "@/components/features/path/LightBurst"
import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { describeMilestone } from "@/features/streak/streak-rewards"
import { useIsClient } from "@/libs/use-is-client"

/**
 * ユニットの完了と同じ長さ（C8 の 2 秒）
 */
const MILESTONE_CELEBRATION_MS = 2000

/**
 * ルミが浮き上がり終わる頃に光の粒を出す
 */
const BURST_DELAY_MS = 360

/**
 * 連続日数の節目のお祝い。画面全体に重ね、2 秒で閉じる（押す・キーで先に閉じる）。
 * 同じことは連続日数の下の 1 行に残すので、読み上げず（aria-hidden）、フォーカスも入力も止めない。
 * 祖先の transform の動きに fixed が閉じ込められないよう、body に出す
 */
export function StreakMilestoneCelebration({ milestone, onClose }: { milestone: number, onClose: () => void }) {
  const isClient = useIsClient()
  const close = useEffectEvent(onClose)

  useEffect(() => {
    /**
     * お祝いを閉じる。時間切れ・押す・キーのどれでも同じ
     */
    const handleClose = () => close()
    const timer = window.setTimeout(handleClose, MILESTONE_CELEBRATION_MS)
    window.addEventListener("pointerdown", handleClose)
    window.addEventListener("keydown", handleClose)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pointerdown", handleClose)
      window.removeEventListener("keydown", handleClose)
    }
  }, [])

  if (!isClient) return null

  return createPortal(
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 grid animate-milestone-veil place-items-center bg-canvas/85 px-4 backdrop-blur-sm">
      <div className="flex flex-col items-center text-center">
        {/**
          * 素材が読めなかったときも数と文の位置を変えないよう、ルミの場所の大きさを決めておく
          */}
        <div className="relative size-40 motion-safe:animate-milestone-rise">
          <MotionSettingLumi isEager pose="proud" size={160} />
          <span className="absolute top-1/2 left-1/2">
            <LightBurst isPlaying delayMs={BURST_DELAY_MS} scale={1} />
          </span>
        </div>
        <p className="mt-2 font-display text-7xl leading-none font-black text-primary tabular-nums motion-safe:animate-completion-pop" style={{ animationDelay: "200ms" }}>
          {milestone}
        </p>
        <p className="mt-3 text-lg font-bold text-fg">{describeMilestone(milestone)}</p>
      </div>
    </div>,
    document.body,
  )
}

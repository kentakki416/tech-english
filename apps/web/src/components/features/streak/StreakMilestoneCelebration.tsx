"use client"

import { useEffect, useEffectEvent, useState } from "react"
import { createPortal } from "react-dom"

import { MotionSettingLumi } from "@/components/ui/MotionSettingLumi"
import { describeMilestone } from "@/features/streak/streak-rewards"
import { useIsClient } from "@/libs/use-is-client"

import { MilestoneBadgeReveal } from "./MilestoneBadgeReveal"

/**
 * お祝いを閉じるまでの時間。画面全体の幕の動き（globals.css の milestone-veil）と同じ長さにする
 */
const MILESTONE_CELEBRATION_MS = 2000

/**
 * 連続日数の節目のお祝い。body に画面全体の幕を重ねてルミと回って出る節目のバッジを見せ、MILESTONE_CELEBRATION_MS で閉じる。押す・キーの 1 回目で動きを最後の形まで飛ばし、2 回目で先に閉じる
 */
export function StreakMilestoneCelebration({ milestone, onClose }: { milestone: number, onClose: () => void }) {
  const isClient = useIsClient()
  const [isStill, setIsStill] = useState(false)
  const close = useEffectEvent(onClose)
  /**
   * 押す・キーを受ける。動いていれば最後の形にし、最後の形なら閉じる
   */
  const handlePress = useEffectEvent(() => {
    if (isStill) close()
    else setIsStill(true)
  })

  useEffect(() => {
    const timer = window.setTimeout(() => close(), MILESTONE_CELEBRATION_MS)
    /**
     * window の押す操作を handlePress に渡す
     */
    const handlePointerDown = () => handlePress()
    /**
     * window のキーを handlePress に渡す。キーを押し続けたときに届く反復（repeat）の keydown は渡さない
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat) handlePress()
    }
    window.addEventListener("pointerdown", handlePointerDown)
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("pointerdown", handlePointerDown)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  if (!isClient) return null

  // 祖先の transform の動きに fixed が閉じ込められないよう、body に出す
  return createPortal(
    // 同じことは連続日数の下の 1 行に残すので、読み上げず（aria-hidden）、フォーカスも入力も止めない
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 grid animate-milestone-veil place-items-center bg-canvas/85 px-4 backdrop-blur-sm">
      <div className="flex flex-col items-center text-center">
        {/* 素材が読めなかったときもバッジと文の位置を変えないよう、ルミの場所の大きさを決めておく */}
        <div className={`size-40 ${isStill ? "" : "motion-safe:animate-milestone-rise"}`}>
          <MotionSettingLumi isEager pose="proud" size={160} />
        </div>
        <MilestoneBadgeReveal isStill={isStill} milestone={milestone} />
        <p className="mt-3 text-lg font-bold text-fg">{describeMilestone(milestone)}</p>
      </div>
    </div>,
    document.body,
  )
}

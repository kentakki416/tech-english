"use client"

import type { ComponentProps } from "react"

import { useIsCharacterMotionStopped } from "./character-motion"
import { Lumi } from "./Lumi"
import type { LumiPose } from "./lumi-poses"

/**
 * 画面に出すルミを描く。設定の「キャラクターの動きを止める」がオンなら、isAnimated に関わらず最初の描画から静止画にする。
 * ほかの props は Lumi と同じ
 */
export function MotionSettingLumi({ isAnimated = true, ...lumiProps }: ComponentProps<typeof Lumi>) {
  const isCharacterMotionStopped = useIsCharacterMotionStopped()
  return <Lumi {...lumiProps} isAnimated={isAnimated && !isCharacterMotionStopped} />
}

/**
 * 空の状態（まだ何も無い画面）に出すルミを、640px 未満は 64px・640px 以上は 120px の大きさで、読み込みを遅らせずに描く
 */
export function EmptyStateLumi({ className = "", pose }: { className?: string, pose: LumiPose }) {
  /**
   * 空の状態は出るときは必ずファーストビューにあり、640px 以上ではルミが LCP の要素になるので、遅らせずに読む。
   * 640px 未満は 64px にし、375×667 でも空の状態のボタンをファーストビューに入れる
   */
  return <MotionSettingLumi isEager className={`size-16 sm:size-30 ${className}`} pose={pose} size={120} />
}

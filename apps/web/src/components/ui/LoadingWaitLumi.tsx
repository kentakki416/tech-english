"use client"

import { useIsCharacterMotionStopped } from "./character-motion"
import { Lumi } from "./Lumi"

/**
 * 読み込み中の待ちに出す、浮き沈みするルミ（fly）を size の大きさで、読み上げない飾りとして描く。
 * 設定の「キャラクターの動きを止める」がオンなら、浮き沈みも絵の中の動きも止めた静止画にする
 */
export function LoadingWaitLumi({ size }: { size: number }) {
  const isCharacterMotionStopped = useIsCharacterMotionStopped()
  return (
    <div aria-hidden className={`mb-2 ${isCharacterMotionStopped ? "" : "loading-wait-float"}`}>
      <Lumi isEager isAnimated={!isCharacterMotionStopped} pose="fly" size={size} />
    </div>
  )
}

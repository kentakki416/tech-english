"use client"

import { GAME_DEPTH_SAMPLES } from "./game-depth-samples"
import { SampleCardGallery } from "./SampleCardGallery"

export const GAME_DEPTH_GALLERY_ID = "game-depth"

/**
 * 立体とゲームの手触りの見本 1 つ（EffectSample の id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildGameDepthAnchorId = (sampleId: string): string => `game-depth-${sampleId}`

/**
 * 立体とゲームの手触りの方向の見本を、1 つずつカードにして並べる
 */
export function GameDepthGallery() {
  return <SampleCardGallery buildAnchorId={buildGameDepthAnchorId} description="光は上から当たり、押せる物は面・縁の光・厚み・床の影の 4 層で作ります。押せない物は面を平らにします。「もう一度」で最初から動かします。" id={GAME_DEPTH_GALLERY_ID} samples={GAME_DEPTH_SAMPLES} title="立体とゲームの手触り（方向の見本）" />
}

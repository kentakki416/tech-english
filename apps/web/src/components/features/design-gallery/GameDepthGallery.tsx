"use client"

import { EffectSampleCard } from "./EffectGallery"
import { GAME_DEPTH_SAMPLES } from "./game-depth-samples"

export const GAME_DEPTH_GALLERY_ID = "game-depth"

/**
 * 立体とゲームの手触りの見本 1 つ（EffectSample の id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildGameDepthAnchorId = (sampleId: string): string => `game-depth-${sampleId}`

/**
 * 立体とゲームの手触りの方向の見本を、1 つずつカードにして並べる
 */
export function GameDepthGallery() {
  return (
    <section aria-labelledby="game-depth-gallery-heading" className="mt-12" id={GAME_DEPTH_GALLERY_ID}>
      <h2 className="text-base font-semibold text-fg" id="game-depth-gallery-heading">立体とゲームの手触り（方向の見本）</h2>
      <p className="mt-1 text-sm text-fg-muted">光は上から当たり、押せる物は面・縁の光・厚み・床の影の 4 層で作ります。「もう一度」で最初から動かします。</p>
      <ul className="mt-5 grid gap-4 lg:grid-cols-2">
        {GAME_DEPTH_SAMPLES.map(sample => (
          <li key={sample.id} id={buildGameDepthAnchorId(sample.id)}>
            <EffectSampleCard sample={sample} />
          </li>
        ))}
      </ul>
    </section>
  )
}

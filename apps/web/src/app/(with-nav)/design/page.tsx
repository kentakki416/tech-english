import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CharacterProposalGallery } from "@/components/features/design-gallery/CharacterProposalGallery"
import { DesignGalleryToc } from "@/components/features/design-gallery/DesignGalleryToc"
import { EffectGallery } from "@/components/features/design-gallery/EffectGallery"
import { GameDepthGallery } from "@/components/features/design-gallery/GameDepthGallery"
import { LumiPoseGallery } from "@/components/features/design-gallery/LumiPoseGallery"
import { isDesignGalleryEnabled } from "@/features/design-gallery/design-gallery-visibility"

export const metadata: Metadata = {
  title: "デザイン",
}

/**
 * デザインの見本の画面。目次と、ルミのポーズ・キャラクターの案・演出の部品・立体とゲームの手触りの方向の見本を表示する。見本を出さない環境では 404 にする
 */
export default function DesignGalleryPage() {
  if (!isDesignGalleryEnabled()) notFound()

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">デザイン</h1>
      <p className="mt-1 text-sm text-fg-muted">ルミのポーズ、キャラクターの案、演出の部品、立体とゲームの手触りの方向の見本です。公開の前に外します。</p>
      <DesignGalleryToc />
      <LumiPoseGallery />
      <CharacterProposalGallery />
      <EffectGallery />
      <GameDepthGallery />
    </main>
  )
}

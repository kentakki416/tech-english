import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { EffectGallery } from "@/components/features/design-gallery/EffectGallery"
import { LumiPoseGallery } from "@/components/features/design-gallery/LumiPoseGallery"
import { isDesignGalleryEnabled } from "@/features/design-gallery/design-gallery-visibility"

export const metadata: Metadata = {
  title: "デザイン",
}

export default function DesignGalleryPage() {
  if (!isDesignGalleryEnabled()) notFound()

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-xl font-semibold text-fg">デザイン</h1>
      <p className="mt-1 text-sm text-fg-muted">ルミのポーズと演出の部品の見本です。公開の前に外します。</p>
      <LumiPoseGallery />
      <EffectGallery />
    </main>
  )
}

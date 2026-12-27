"use client"

import { EFFECT_SAMPLES } from "./effect-samples"
import { SampleCardGallery } from "./SampleCardGallery"

export const EFFECT_GALLERY_ID = "effects"

/**
 * 演出の部品の見本 1 つ（EffectSample の id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildEffectAnchorId = (sampleId: string): string => `effect-${sampleId}`

/**
 * 演出の部品の見本を、1 つずつカードにして並べる
 */
export function EffectGallery() {
  return <SampleCardGallery buildAnchorId={buildEffectAnchorId} description="「もう一度」で最初から動かします。" id={EFFECT_GALLERY_ID} samples={EFFECT_SAMPLES} title="演出の部品" />
}

"use client"

import { useState } from "react"

import { Button } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"

import { EFFECT_SAMPLES, type EffectSample } from "./effect-samples"

export const EFFECT_GALLERY_ID = "effects"

/**
 * 演出の部品の見本 1 つ（EffectSample の id）の札の、ページ内リンクの行き先の id を返す
 */
export const buildEffectAnchorId = (sampleId: string): string => `effect-${sampleId}`

/**
 * 演出の部品の見本を、1 つずつカードにして並べる
 */
export function EffectGallery() {
  return (
    <section aria-labelledby="effect-gallery-heading" className="mt-12" id={EFFECT_GALLERY_ID}>
      <h2 className="text-base font-semibold text-fg" id="effect-gallery-heading">演出の部品</h2>
      <p className="mt-1 text-sm text-fg-muted">「もう一度」で最初から動かします。</p>
      <ul className="mt-5 grid gap-4 lg:grid-cols-2">
        {EFFECT_SAMPLES.map(sample => (
          <li key={sample.id} id={buildEffectAnchorId(sample.id)}>
            <EffectSampleCard sample={sample} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * 演出の部品の見本を 1 つ、題名・説明・動きを減らす設定での見え方と一緒に出す。「もう一度」を押すと見本を作り直し、動きを最初から見せる
 */
export function EffectSampleCard({ sample }: { sample: EffectSample }) {
  const [replayCount, setReplayCount] = useState(0)

  return (
    <Panel as="div">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-fg">{sample.title}</h3>
          <p className="mt-1 text-xs text-fg-muted">{sample.description}</p>
        </div>
        <Button aria-label={`もう一度：${sample.title}`} size="sm" variant="secondary" onClick={() => setReplayCount(count => count + 1)}>
          もう一度
        </Button>
      </div>
      {/**
        * 数え上げと CSS のアニメーションは描いたときに 1 回だけ動くので、key を変えて作り直す
        */}
      <div key={replayCount} aria-label={sample.title} className="mt-4" role="group">{sample.render()}</div>
      <p className="mt-4 text-xs text-fg-faint">動きを減らす設定では：{sample.reducedMotionAppearance}</p>
    </Panel>
  )
}

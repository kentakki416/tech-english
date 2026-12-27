"use client"

import { useState } from "react"

import { Button } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"

import type { EffectSample } from "./effect-samples"

/**
 * デザインの頁の区画を 1 つ描く。見出し（title）・説明（description）の下に、見本（samples）を 1 つずつ札にして並べる。
 * 区画の要素には id を、見本の札には buildAnchorId で作った id を付け、目次から飛べるようにする
 */
export function SampleCardGallery({ buildAnchorId, description, id, samples, title }: { buildAnchorId: (sampleId: string) => string, description: string, id: string, samples: readonly EffectSample[], title: string }) {
  const headingId = `${id}-gallery-heading`

  return (
    <section aria-labelledby={headingId} className="mt-12" id={id}>
      <h2 className="text-base font-semibold text-fg" id={headingId}>{title}</h2>
      <p className="mt-1 text-sm text-fg-muted">{description}</p>
      <ul className="mt-5 grid gap-4 lg:grid-cols-2">
        {samples.map(sample => (
          <li key={sample.id} id={buildAnchorId(sample.id)}>
            <SampleCard sample={sample} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * 見本を 1 つ、題名・説明・動きを減らす設定での見え方と一緒に出す。「もう一度」を押すと見本を作り直し、動きを最初から見せる
 */
function SampleCard({ sample }: { sample: EffectSample }) {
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

"use client"

import { useState } from "react"

import { Lumi } from "@/components/ui/Lumi"
import { LUMI_POSES } from "@/components/ui/lumi-poses"
import { Panel } from "@/components/ui/Panel"
import { SegmentedControl } from "@/components/ui/SegmentedControl"

const SIZE_OPTIONS = [
  { label: "64px", value: "64" },
  { label: "96px", value: "96" },
  { label: "120px", value: "120" },
  { label: "160px", value: "160" },
] as const

type LumiSizeOption = (typeof SIZE_OPTIONS)[number]["value"]

/**
 * ルミのポーズごとに、動く版と静止画を並べて出す。大きさを切り替えると、すべての絵の大きさを変える
 */
export function LumiPoseGallery() {
  const [sizeOption, setSizeOption] = useState<LumiSizeOption>("120")
  const lumiSize = Number(sizeOption)

  return (
    <section aria-labelledby="lumi-pose-gallery-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-fg" id="lumi-pose-gallery-heading">ルミのポーズ</h2>
          <p className="mt-1 text-sm text-fg-muted">
            ポーズごとに動く版と静止画を並べています。静止画は「動きを減らす」設定のときに出る絵で、その設定では動く版も静止画に替わります。
          </p>
        </div>
        <SegmentedControl label="ルミの大きさ" options={SIZE_OPTIONS} value={sizeOption} onChange={setSizeOption} />
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LUMI_POSES.map(pose => (
          <li key={pose}>
            <Panel as="div">
              <h3 className="font-code text-sm text-fg">{pose}</h3>
              <div className="mt-3 flex flex-wrap justify-around gap-4">
                <figure className="flex flex-col items-center gap-2">
                  <Lumi pose={pose} size={lumiSize} />
                  <figcaption className="text-xs text-fg-muted">動く版</figcaption>
                </figure>
                <figure className="flex flex-col items-center gap-2">
                  <Lumi isAnimated={false} pose={pose} size={lumiSize} />
                  <figcaption className="text-xs text-fg-muted">静止画</figcaption>
                </figure>
              </div>
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  )
}

import type { ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"

import { convertProgressToPercent } from "./progress-percent"

type ProgressRingSize = "md" | "sm"

type ProgressRingTone = "primary" | "select"

/**
 * 箱の大きさと、viewBox（md は 36、sm は 24）の中の輪の半径・太さ
 */
const RING_SIZE: Record<ProgressRingSize, { boxClassName: string, center: number, radius: number, strokeWidth: number }> = {
  md: { boxClassName: defineClassNames("size-9"), center: 18, radius: 14, strokeWidth: 4 },
  sm: { boxClassName: defineClassNames("size-6"), center: 12, radius: 10, strokeWidth: 2.5 },
}

const RING_TONE_CLASS: Record<ProgressRingTone, string> = defineClassNames({
  primary: "stroke-primary",
  select: "stroke-select",
})

/**
 * 進み（0〜1）を、上から時計回りに満ちる輪で描き、輪の中に children を重ねる（読み上げない）。満ちる部分の色は tone で選ぶ
 */
export function ProgressRing({ children, ratio, size, tone }: { children?: ReactNode, ratio: number, size: ProgressRingSize, tone: ProgressRingTone }) {
  const percent = convertProgressToPercent(ratio)
  const { boxClassName, center, radius, strokeWidth } = RING_SIZE[size]
  return (
    <span aria-hidden className={`relative grid shrink-0 place-items-center ${boxClassName}`}>
      <svg className="absolute inset-0 size-full -rotate-90" fill="none" strokeWidth={strokeWidth} viewBox={`0 0 ${center * 2} ${center * 2}`}>
        <circle className="stroke-line-strong" cx={center} cy={center} r={radius} />
        {/**
          * 0% で丸い端だけの点を描かないよう、満たす分が無いときは線を描かない
          */}
        {percent > 0 && <circle className={RING_TONE_CLASS[tone]} cx={center} cy={center} pathLength={100} r={radius} strokeDasharray={`${percent} 100`} strokeLinecap="round" />}
      </svg>
      {/**
        * 絶対配置の輪（svg）より手前に描くよう、children を位置を持つ要素で包む
        */}
      <span className="relative grid place-items-center">{children}</span>
    </span>
  )
}

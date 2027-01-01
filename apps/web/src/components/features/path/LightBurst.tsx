"use client"

import { useEffect, useRef } from "react"

import { EASE_OUT_SOFT } from "@/features/path/lumi-jump-keyframes"
import { defineClassNames } from "@/libs/class-names"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

const PARTICLE_COUNT = 18

const PARTICLE_MS = 1000

/**
 * 粒の遅れの最大。粒は番号で、遅れ 0・最大の半分・最大を順に使う
 */
export const LIGHT_BURST_MAX_DELAY_MS = 80

/**
 * ルミを 160px で出すときの飛ぶ距離。粒の番号で 3 つを順に使う
 */
const DISTANCES_AT_160 = [84, 108, 96]

const FALL_PX = 28

const POINT_CLASS = defineClassNames("pointer-events-none absolute top-0 left-0 rounded-full")

const POINT_COLOR_CLASS = defineClassNames("bg-primary shadow-[0_0_8px_1px_var(--color-primary)]")

const WHITE_POINT_COLOR_CLASS = defineClassNames("bg-fg shadow-[0_0_8px_1px_var(--color-fg)]")

const STRIP_CLASS = defineClassNames("pointer-events-none absolute top-0 left-0 mt-[-5.5px] -ml-0.5 h-[11px] w-1 rounded-[2px] bg-select")

/**
 * 光の粒 1 つの見た目（点か帯か・色・大きさ）と、飛ぶ先・遅れ・回転を、粒の番号・粒の数・大きさの倍率から決める。粒は全周に同じ角度ずつ並べる。
 * 乱数を使わないので、毎回同じ形に飛ぶ
 */
const buildParticle = (index: number, count: number, scale: number) => {
  const isStrip = index % 3 === 2
  const radians = ((10 + (360 / count) * index) * Math.PI) / 180
  const distance = DISTANCES_AT_160[index % 3] * scale
  return {
    className: isStrip ? STRIP_CLASS : `${POINT_CLASS} ${index % 6 === 4 ? WHITE_POINT_COLOR_CLASS : POINT_COLOR_CLASS}`,
    delayMs: ((index % 3) / 2) * LIGHT_BURST_MAX_DELAY_MS,
    size: isStrip ? null : index % 2 === 0 ? 8 : 6,
    turn: index % 2 === 0 ? 180 : -180,
    x: Math.sin(radians) * distance,
    y: -Math.cos(radians) * distance,
  }
}

/**
 * 光の粒（ホタル）を count 個、全周に飛ばし、1 つずつ durationMs で消す。isPlaying が true になるたびに 1 回出し、動きを減らす設定では出さない。
 * scale はルミを 160px で出すときを 1 とした大きさ
 */
export function LightBurst({
  count = PARTICLE_COUNT,
  delayMs = 0,
  durationMs = PARTICLE_MS,
  isPlaying,
  scale,
}: {
  count?: number
  delayMs?: number
  durationMs?: number
  isPlaying: boolean
  scale: number
}) {
  const layerRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    if (!layer || !isPlaying || readPrefersReducedMotion()) return
    const particleElements = Array.from({ length: count }, (_, index) => {
      const particle = buildParticle(index, count, scale)
      const element = document.createElement("i")
      element.className = particle.className
      if (particle.size !== null) {
        element.style.width = `${particle.size}px`
        element.style.height = `${particle.size}px`
        element.style.margin = `${-particle.size / 2}px 0 0 ${-particle.size / 2}px`
      }
      layer.append(element)
      element.animate(
        [
          { opacity: 0, transform: "translate(0, 0) rotate(0deg) scale(0.4)" },
          { offset: 0.12, opacity: 1 },
          { offset: 0.55, opacity: 1, transform: `translate(${particle.x}px, ${particle.y}px) rotate(${particle.turn * 0.6}deg) scale(1)` },
          { opacity: 0, transform: `translate(${particle.x}px, ${particle.y + FALL_PX * scale}px) rotate(${particle.turn}deg) scale(0.7)` },
        ],
        // 遅れは setTimeout でなく delay で付け、finish したときに消えた状態で終わるようにする
        { delay: delayMs + particle.delayMs, duration: durationMs, easing: EASE_OUT_SOFT, fill: "both" },
      )
      return element
    })
    return () => {
      for (const element of particleElements) element.remove()
    }
  }, [count, delayMs, durationMs, isPlaying, scale])

  return <span ref={layerRef} aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" />
}

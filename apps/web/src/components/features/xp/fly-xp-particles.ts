"use client"

import {
  buildXpFlightKeyframes,
  calculateXpFlightParticleDelay,
  XP_FLIGHT_PARTICLE_COUNT,
  XP_FLIGHT_PARTICLE_MS,
  XP_LANDING_BUMP_MS,
} from "@/features/xp/xp-flight"
import { defineClassNames } from "@/libs/class-names"

/**
 * 画面に固定した藤色（XP の色）の光の粒。中心を置いた点に合わせ、ナビ（z-30）より手前に出す
 */
const PARTICLE_CLASS = defineClassNames("pointer-events-none fixed z-40 mt-[-5px] ml-[-5px] size-2.5 rounded-full bg-select opacity-0 shadow-[0_0_12px_3px_var(--color-select)]")

/**
 * 要素の中心の、画面の上での位置を返す
 */
const findCenter = (element: Element) => {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/**
 * 要素の中心が窓の中にあり、ほかの要素（張り付く区画・ナビなど）に覆われていなければ true を返す。pointer-events: none の要素は覆うものに数えない
 */
export const isElementCenterVisible = (element: Element): boolean => {
  const center = findCenter(element)
  const topElement = document.elementFromPoint(center.x, center.y)
  return topElement !== null && element.contains(topElement)
}

/**
 * from（得た XP の数）の中心から to（XP の札）の中心へ、光の粒を 1 つずつずらして飛ばし、最後の粒が着いたら粒を消して onLand を呼ぶ。
 * 位置は呼んだときに 1 回だけ測る。返す関数を呼ぶと、途中でも粒を消して止める（onLand は呼ばない）
 */
export const flyXpParticles = ({ from, onLand, to }: { from: Element, onLand: () => void, to: Element }): () => void => {
  const start = findCenter(from)
  const end = findCenter(to)
  const particles = Array.from({ length: XP_FLIGHT_PARTICLE_COUNT }, (_, index) => {
    const element = document.createElement("i")
    element.className = PARTICLE_CLASS
    element.style.left = `${start.x}px`
    element.style.top = `${start.y}px`
    element.setAttribute("aria-hidden", "true")
    // 区画の中に置くと、出る動きの transform を持つ祖先が fixed の基準になって、位置がずれたり overflow のある祖先で切れたりするので、body に足す
    document.body.append(element)
    const animation = element.animate(
      buildXpFlightKeyframes({ index, x: end.x - start.x, y: end.y - start.y }),
      { delay: calculateXpFlightParticleDelay(index), duration: XP_FLIGHT_PARTICLE_MS, fill: "both" },
    )
    return { animation, element }
  })
  /**
   * 飛ばした粒をすべて body から外す
   */
  const removeParticles = () => {
    for (const particle of particles) particle.element.remove()
  }
  const lastAnimation = particles.at(-1)?.animation
  if (lastAnimation) {
    lastAnimation.onfinish = () => {
      removeParticles()
      onLand()
    }
  }
  return () => {
    if (lastAnimation) lastAnimation.onfinish = null
    removeParticles()
  }
}

/**
 * XP の札を 1 回ふくらませて戻す（transform だけを動かす）
 */
export const bumpXpChip = (chip: Element) => {
  chip.animate(
    [{ transform: "scale(1)" }, { offset: 0.35, transform: "scale(1.14)" }, { transform: "scale(1)" }],
    { duration: XP_LANDING_BUMP_MS, easing: "ease-out" },
  )
}

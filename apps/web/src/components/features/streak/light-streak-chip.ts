import { defineClassNames } from "@/libs/class-names"

import { STREAK_HUD_LAMP_ATTRIBUTE } from "./streak-hud-hold"

/**
 * 連続日数の明かりが灯る動き
 */
export const STREAK_LAMP_LIGHTING_CLASS = defineClassNames("motion-safe:animate-streak-lamp-light")

/**
 * ナビの連続学習日数の札（chip）の明かりの点を、1 回灯す動きにする（transform と opacity だけを動かす）。動き終わったら動きのクラスを外す
 */
export const lightStreakChip = (chip: HTMLElement) => {
  const lamp = chip.querySelector(`[${STREAK_HUD_LAMP_ATTRIBUTE}]`)
  if (!lamp) return
  lamp.classList.add(STREAK_LAMP_LIGHTING_CLASS)
  lamp.addEventListener("animationend", () => lamp.classList.remove(STREAK_LAMP_LIGHTING_CLASS), { once: true })
}

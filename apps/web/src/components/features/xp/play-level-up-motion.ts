"use client"

import { LEVEL_UP_ANIMATIONS } from "@/features/xp/level-up-motion"

import { LEVEL_RING_FILL_ATTRIBUTE } from "./XpChip"

/**
 * レベルが上がった演出の動きを始める。完了の区画の「Lv N」の札（chip）・その後ろの光（glow）・「レベルアップ」の字（label）を動かし、
 * ナビの HUD の XP の札（hudChip）があれば、その中のレベルの輪に重ねた満ちた輪を灯してから消す。返す関数を呼ぶと、途中でも動きを止めて最後の形にする
 */
export const playLevelUpMotion = ({ chip, glow, hudChip, label }: { chip: Element, glow: Element, hudChip: Element | null, label: Element }): () => void => {
  const ringFill = hudChip?.querySelector(`[${LEVEL_RING_FILL_ATTRIBUTE}]`) ?? null
  const animations = [
    chip.animate(LEVEL_UP_ANIMATIONS.chip.keyframes, LEVEL_UP_ANIMATIONS.chip.options),
    glow.animate(LEVEL_UP_ANIMATIONS.glow.keyframes, LEVEL_UP_ANIMATIONS.glow.options),
    label.animate(LEVEL_UP_ANIMATIONS.label.keyframes, LEVEL_UP_ANIMATIONS.label.options),
    ...(ringFill ? [ringFill.animate(LEVEL_UP_ANIMATIONS.ringFill.keyframes, LEVEL_UP_ANIMATIONS.ringFill.options)] : []),
  ]
  return () => {
    for (const animation of animations) animation.cancel()
  }
}

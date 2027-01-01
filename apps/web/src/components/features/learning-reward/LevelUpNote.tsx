"use client"

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { bumpXpChip } from "@/components/features/xp/fly-xp-particles"
import { levelHudHold } from "@/components/features/xp/level-hud-hold"
import { playLevelUpMotion } from "@/components/features/xp/play-level-up-motion"
import { HUD_SLAB_CHIP_CLASS } from "@/components/ui/hud-chip-class-name"
import { ProgressRing } from "@/components/ui/ProgressRing"
import { LEVEL_UP_BURST_MS, LEVEL_UP_DURATION_MS } from "@/features/xp/level-up-motion"
import { describeLevelUp } from "@/features/xp/xp-level"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

import { COMPLETION_ROW_GAP_CLASS } from "./completion-row-gap-class-name"

/**
 * 完了の区画に、上がった先のレベル（level）を「Lv N」の札と「レベルアップ」の字で出す。行の場所は最初から取っておき、出す順が来る（hasTurnCome）まで見せない。
 * isAnimated のときは、順が来たら札が「ため → はじける → 落ち着く」で出て、はじける時刻に光の粒と効果音を出す。
 * isHudTarget なら、出した直後からナビの HUD のレベルを前の値で止め、ためる間に HUD のレベルの輪を満たし、はじける時刻に次のレベルへ替えてふくらませる。
 * 動いている間に押すかキーを押すと最後の形にする（はじける前なら効果音を鳴らさず、HUD のレベルはふくらませずに替える）。
 * 動きを減らす設定では、順が来たら最後の形で出して効果音を鳴らし、HUD のレベルは止めない。isAnimated でなければ最初から最後の形で出し、鳴らさない
 */
export function LevelUpNote({ hasTurnCome, isAnimated, isHudTarget, level }: { hasTurnCome: boolean, isAnimated: boolean, isHudTarget: boolean, level: number }) {
  const chipRef = useRef<HTMLSpanElement>(null)
  const glowRef = useRef<HTMLSpanElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const hasPlayedSoundRef = useRef(false)
  const isReducedMotion = usePrefersReducedMotion()
  const { playLevelUp } = useSoundEffects()
  const [isSettled, setIsSettled] = useState(false)
  const isShown = hasTurnCome || !isAnimated
  const isPlaying = isAnimated && hasTurnCome && !isReducedMotion && !isSettled
  const isHudLevelHeld = isAnimated && isHudTarget && !isReducedMotion && !isSettled

  /**
   * 効果音を、まだ鳴らしていなければ 1 回だけ鳴らす
   */
  const playLevelUpOnce = useEffectEvent(() => {
    if (hasPlayedSoundRef.current) return
    hasPlayedSoundRef.current = true
    playLevelUp()
  })

  // 完了の後の描き直しでナビの札が新しいレベルを受け取っても、はじけるまで前のレベルのまま出す
  useEffect(() => {
    if (!isHudLevelHeld) return
    levelHudHold.hold()
    return () => levelHudHold.release()
  }, [isHudLevelHeld])

  useEffect(() => {
    if (isAnimated && hasTurnCome && isReducedMotion) playLevelUpOnce()
  }, [hasTurnCome, isAnimated, isReducedMotion])

  // 見せた最初のコマから動きの最初の形で描くよう、色を塗る前に動きを始める
  useLayoutEffect(() => {
    const chip = chipRef.current
    const glow = glowRef.current
    const label = labelRef.current
    if (!isPlaying || !chip || !glow || !label) return
    const stopMotion = playLevelUpMotion({ chip, glow, hudChip: isHudTarget ? levelHudHold.findShownChip() : null, label })
    const burstTimer = window.setTimeout(() => {
      playLevelUpOnce()
      if (!isHudTarget) return
      // ナビの札の新しいレベルは完了の後の再描画で届き、はじける時刻より遅れることがあるので、はじけたときではなくレベルが替わったときにふくらませる
      levelHudHold.markLanded(bumpXpChip)
      levelHudHold.release()
    }, LEVEL_UP_BURST_MS)
    /**
     * 動きをやめ、最後の形にする
     */
    const settleLevelUp = () => setIsSettled(true)
    /**
     * キーを押したら最後の形にする。キーを押し続けたときに届く反復（repeat）の keydown では何もしない
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat) settleLevelUp()
    }
    window.addEventListener("pointerdown", settleLevelUp)
    window.addEventListener("keydown", handleKeyDown)
    const settleTimer = window.setTimeout(settleLevelUp, LEVEL_UP_DURATION_MS)
    return () => {
      window.clearTimeout(burstTimer)
      window.clearTimeout(settleTimer)
      window.removeEventListener("pointerdown", settleLevelUp)
      window.removeEventListener("keydown", handleKeyDown)
      stopMotion()
    }
  }, [isHudTarget, isPlaying])

  return (
    <p className={`flex items-center justify-center gap-2.5 ${COMPLETION_ROW_GAP_CLASS} ${isShown ? "" : "opacity-0"}`}>
      <span aria-hidden className="relative grid place-items-center">
        <span ref={glowRef} className="absolute -inset-3 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-select)_55%,transparent),transparent)] opacity-0" />
        {/* 光の粒は札より先に置いて札の後ろに描き、札の縁の外へ飛んだところから見せる */}
        <span className="absolute top-1/2 left-1/2">
          <LightBurst delayMs={LEVEL_UP_BURST_MS} isPlaying={isPlaying} scale={0.5} />
        </span>
        <span ref={chipRef} className={`relative ${HUD_SLAB_CHIP_CLASS} gap-1 py-0.5 pr-1`}>
          <span className="text-xs font-bold text-fg-muted">Lv</span>
          <ProgressRing ratio={1} size="md" tone="select">
            <span className="text-sm leading-none font-extrabold text-fg tabular-nums">{level}</span>
          </ProgressRing>
        </span>
      </span>
      <span ref={labelRef} aria-hidden className="font-display text-base font-extrabold text-select">レベルアップ</span>
      <span className="sr-only">{describeLevelUp(level)}</span>
    </p>
  )
}

import { clamp01, EASINGS, lerp } from "../easing"

export const LANTERN_OPEN_DURATION_MS = 1200
const LANTERN_FRAME_COUNT = 18

type LanternFrame = {
  durationMs: number
  index: number
  sampleMs: number
  startMs: number
}

export type LanternState = {
  beamOpacity: number
  bodyRoll: number
  bodyScaleXZ: number
  bodyScaleY: number
  coreEmissive: number
  coreScale: number
  coreY: number
  lightIntensity: number
  ribAngle: number
  roofRx: number
  roofScale: number
  roofY: number
  roofZ: number
  shellEmissive: number
  sparkLift: number
  sparkOpacity: number
}

export const LANTERN_BASE_TOP = 0.22
export const LANTERN_BODY_HEIGHT = 1

export const LANTERN_CLOSED: LanternState = {
  beamOpacity: 0,
  bodyRoll: 0,
  bodyScaleXZ: 1,
  bodyScaleY: 1,
  coreEmissive: 0.6,
  coreScale: 1,
  coreY: LANTERN_BASE_TOP + 0.48,
  lightIntensity: 0.25,
  ribAngle: 0,
  roofRx: 0,
  roofScale: 1,
  roofY: 0,
  roofZ: 0,
  shellEmissive: 0.05,
  sparkLift: 0,
  sparkOpacity: 0.75,
}

const LANTERN_PEAK: Pick<LanternState, "beamOpacity" | "roofRx" | "roofY" | "roofZ"> = {
  beamOpacity: 0.26,
  roofRx: -0.35,
  roofY: 0.8,
  roofZ: -0.25,
}

/**
 * 開いた籠は完了したマスに残り続けるので、浮いた屋根と光の柱を残さない
 */
export const LANTERN_OPENED: LanternState = {
  beamOpacity: 0,
  bodyRoll: 0,
  bodyScaleXZ: 1,
  bodyScaleY: 1,
  coreEmissive: 1.8,
  coreScale: 1.15,
  coreY: LANTERN_BASE_TOP + 0.92,
  lightIntensity: 1,
  ribAngle: 0.3,
  roofRx: -0.35,
  roofScale: 0,
  roofY: 1.1,
  roofZ: -0.25,
  shellEmissive: 0.3,
  sparkLift: 1,
  sparkOpacity: 0,
}

export const buildLanternFrames = (): LanternFrame[] => {
  const durationMs = LANTERN_OPEN_DURATION_MS / LANTERN_FRAME_COUNT
  return Array.from({ length: LANTERN_FRAME_COUNT }, (_, index) => ({
    durationMs,
    index,
    sampleMs: durationMs * (index + 0.5),
    startMs: durationMs * index,
  }))
}

const calculateProgress = (elapsedMs: number, startMs: number, durationMs: number) => clamp01((elapsedMs - startMs) / durationMs)

/**
 * 開き始めからの経過時間での籠の形
 */
export const resolveLanternState = (elapsedMs: number): LanternState => {
  if (elapsedMs <= 0) return LANTERN_CLOSED
  if (elapsedMs >= LANTERN_OPEN_DURATION_MS) return LANTERN_OPENED
  const anticipation = calculateProgress(elapsedMs, 0, 180)
  const crouch = EASINGS.crouch(anticipation)
  const recover = EASINGS.back(calculateProgress(elapsedMs, 180, 280))
  const isSquashed = elapsedMs < 180
  const roofUp = EASINGS.outSoft(calculateProgress(elapsedMs, 180, 380))
  const roofAway = EASINGS.inOut(calculateProgress(elapsedMs, 600, 360))
  const ribK = EASINGS.back(calculateProgress(elapsedMs, 200, 420))
  const coreK = EASINGS.back(calculateProgress(elapsedMs, 220, 480))
  const lightK = EASINGS.outSoft(calculateProgress(elapsedMs, 220, 480))
  const settleK = EASINGS.inOut(calculateProgress(elapsedMs, 700, 400))
  const beamUp = EASINGS.outSoft(calculateProgress(elapsedMs, 240, 280))
  const beamDown = EASINGS.inOut(calculateProgress(elapsedMs, 700, 400))
  const sparkK = EASINGS.outSoft(calculateProgress(elapsedMs, 300, 400))
  const peakCoreEmissive = 2.2
  const peakLight = 1.2
  return {
    beamOpacity: LANTERN_PEAK.beamOpacity * beamUp * (1 - beamDown),
    bodyRoll: isSquashed ? Math.sin(anticipation * Math.PI * 3) * 0.05 * (1 - anticipation * 0.5) : 0,
    bodyScaleXZ: isSquashed ? lerp(1, 1.05, crouch) : lerp(1.05, 1, recover),
    bodyScaleY: isSquashed ? lerp(1, 0.92, crouch) : lerp(0.92, 1, recover),
    coreEmissive: lerp(lerp(lerp(0.6, 1.2, anticipation), peakCoreEmissive, lightK), LANTERN_OPENED.coreEmissive, settleK),
    coreScale: lerp(1, LANTERN_OPENED.coreScale, coreK),
    coreY: lerp(LANTERN_CLOSED.coreY, LANTERN_OPENED.coreY, coreK),
    lightIntensity: lerp(lerp(lerp(0.8, 1.6, anticipation), peakLight, lightK), LANTERN_OPENED.lightIntensity, settleK),
    ribAngle: lerp(0, LANTERN_OPENED.ribAngle, ribK),
    roofRx: lerp(0, LANTERN_PEAK.roofRx, roofUp),
    roofScale: 1 - roofAway,
    roofY: lerp(lerp(0, LANTERN_PEAK.roofY, roofUp), LANTERN_OPENED.roofY, roofAway),
    roofZ: lerp(0, LANTERN_PEAK.roofZ, roofUp),
    shellEmissive: lerp(0.05, LANTERN_OPENED.shellEmissive, lightK),
    sparkLift: sparkK,
    sparkOpacity: lerp(LANTERN_CLOSED.sparkOpacity, 0, sparkK),
  }
}

export const forTesting = {
  LANTERN_FRAME_COUNT,
  LANTERN_PEAK,
}

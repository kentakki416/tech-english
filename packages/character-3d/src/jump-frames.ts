import { clamp01, EASINGS, interpolateKeyframes } from "./easing"
import { LUMI_POSES, type LumiPoseValues, mixLumiPoses } from "./poses"

const JUMP_PHASES = [
  { durationMs: 160, frameCount: 3, name: "crouch" },
  { durationMs: 520, frameCount: 8, name: "fly" },
  { durationMs: 280, frameCount: 4, name: "land" },
] as const

export type JumpPhaseName = (typeof JUMP_PHASES)[number]["name"]

export type JumpFrame = {
  durationMs: number
  index: number
  phase: JumpPhaseName
  sampleMs: number
  startMs: number
}

const [CROUCH_PHASE, FLY_PHASE] = JUMP_PHASES
export const JUMP_TAKEOFF_FRAME = CROUCH_PHASE.frameCount
export const JUMP_LANDING_FRAME = CROUCH_PHASE.frameCount + FLY_PHASE.frameCount
export const JUMP_DURATION_MS = JUMP_PHASES.reduce((sum, phase) => sum + phase.durationMs, 0)

/**
 * 踏み切りで 90ms かけて混ぜると、コマ 3 を描く時刻（192.5ms）でまだ待機の顔になるので短くする
 */
const POSE_BLEND_MS = { land: 90, takeoff: 60 } as const
const WING_FLAP = 0.38

export const buildJumpFrames = (): JumpFrame[] => {
  const frames: JumpFrame[] = []
  let phaseStartMs = 0
  for (const phase of JUMP_PHASES) {
    const stepMs = phase.durationMs / phase.frameCount
    for (let i = 0; i < phase.frameCount; i++) {
      const startMs = phaseStartMs + stepMs * i
      frames.push({ durationMs: stepMs, index: frames.length, phase: phase.name, sampleMs: startMs + stepMs / 2, startMs })
    }
    phaseStartMs += phase.durationMs
  }
  return frames
}

export type LumiFrameState = {
  pose: LumiPoseValues
  squash: readonly [number, number]
  wingFlap: number
}

export const resolveJumpFrameState = (frame: JumpFrame): LumiFrameState => {
  const [crouch, fly, land] = JUMP_PHASES
  const e = frame.sampleMs
  if (frame.phase === "crouch") {
    const k = EASINGS.crouch(e / crouch.durationMs)
    return { pose: LUMI_POSES.idle, squash: [1 + 0.12 * k, 1 - 0.16 * k], wingFlap: 0 }
  }
  if (frame.phase === "fly") {
    const p = (e - crouch.durationMs) / fly.durationMs
    return {
      pose: mixLumiPoses(LUMI_POSES.idle, LUMI_POSES.jump, clamp01((e - crouch.durationMs) / POSE_BLEND_MS.takeoff)),
      squash: interpolateKeyframes(p, [[0, [1.12, 0.84]], [0.25, [0.92, 1.1]], [0.6, [1, 1]], [1, [0.96, 1.05]]]),
      /**
       * 15 コマ / 秒で連続の羽ばたきを時刻で拾うと上げ下げが揃わないので、コマごとに交互にする
       */
      wingFlap: (frame.index - JUMP_TAKEOFF_FRAME) % 2 === 0 ? WING_FLAP : -WING_FLAP,
    }
  }
  const landedMs = e - crouch.durationMs - fly.durationMs
  return {
    pose: mixLumiPoses(LUMI_POSES.jump, LUMI_POSES.idle, clamp01(landedMs / POSE_BLEND_MS.land)),
    squash: interpolateKeyframes(landedMs / land.durationMs, [[0, [0.96, 1.05]], [0.25, [1.12, 0.86]], [0.62, [0.98, 1.04]], [1, [1, 1]]], EASINGS.outSoft),
    wingFlap: 0,
  }
}

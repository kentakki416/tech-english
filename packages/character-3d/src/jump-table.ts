import { calculateFootRatio, SHEET_FRAME, SHEET_FRAME_SCALE } from "./frame"
import { buildJumpFrames, JUMP_DURATION_MS, JUMP_LANDING_FRAME, JUMP_TAKEOFF_FRAME, type JumpPhaseName } from "./jump-frames"
import { JUMP_SHEET_NAME, SHEET_FRAME_PX } from "./targets"

export type JumpTable = {
  durationMs: number
  footRatio: number
  frameCount: number
  framePx: number
  frameScale: number
  frames: { index: number, phase: JumpPhaseName, startMs: number }[]
  landingFrame: number
  sheet: string
  takeoffFrame: number
}

export const buildJumpTable = (): JumpTable => {
  const frames = buildJumpFrames()
  return {
    durationMs: JUMP_DURATION_MS,
    footRatio: Math.round(calculateFootRatio(SHEET_FRAME) * 1000) / 1000,
    frameCount: frames.length,
    framePx: SHEET_FRAME_PX,
    frameScale: SHEET_FRAME_SCALE,
    frames: frames.map((frame) => ({ index: frame.index, phase: frame.phase, startMs: Math.round(frame.startMs) })),
    landingFrame: JUMP_LANDING_FRAME,
    sheet: JUMP_SHEET_NAME,
    takeoffFrame: JUMP_TAKEOFF_FRAME,
  }
}

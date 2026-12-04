import type { ExportFrame } from "../frame"

import { buildLanternFrames, LANTERN_BASE_TOP, LANTERN_BODY_HEIGHT, LANTERN_OPEN_DURATION_MS } from "./lantern-frames"

export const LANTERN_OUTPUT_DIR = "apps/web/public/characters/firefly-cage"

/**
 * 閉じた籠が枠いっぱいに入る大きさ。下端を原点より下にするのは、斜め上から見た台の手前の縁を切らないため
 */
export const LANTERN_STILL_FRAME: ExportFrame = { bottom: -0.14, size: 2.12 }

/**
 * 開く途中は屋根と光の柱が籠の上に出るので、静止画の枠より高くし、下端（台）は静止画とそろえる
 */
export const LANTERN_SHEET_FRAME: ExportFrame = { bottom: LANTERN_STILL_FRAME.bottom, size: 3.8 }

const LANTERN_MOUTH_Y = LANTERN_BASE_TOP + LANTERN_BODY_HEIGHT

const LANTERN_STILL_SIZES_PX = [240, 480] as const

const LANTERN_SHEET_FRAME_PX = 192

const LANTERN_MAX_BYTES = {
  sheet: 200 * 1024,
  still240: 12 * 1024,
  still480: 32 * 1024,
} as const

export const LANTERN_ONLY_KEY = "firefly-cage"

export type LanternShape = "closed" | "opened"

type LanternStillTarget = {
  file: string
  kind: "lantern-still"
  maxBytes: number
  shape: LanternShape
  sizePx: (typeof LANTERN_STILL_SIZES_PX)[number]
}

type LanternSheetTarget = {
  file: string
  framePx: number
  kind: "lantern-sheet"
  maxBytes: number
}

export type LanternTarget = LanternSheetTarget | LanternStillTarget

const LANTERN_SHEET_NAME = "firefly-cage-open-sheet.webp"

export const LANTERN_TABLE_FILE = "firefly-cage-open.json"

export const buildLanternTargets = (only: readonly string[] = []): LanternTarget[] => {
  if (only.length > 0 && !only.includes(LANTERN_ONLY_KEY)) return []
  const stills: LanternStillTarget[] = (["closed", "opened"] as const).flatMap((shape) => LANTERN_STILL_SIZES_PX.map((sizePx) => ({
    file: `firefly-cage-${shape}-${sizePx}.webp`,
    kind: "lantern-still" as const,
    maxBytes: sizePx === 240 ? LANTERN_MAX_BYTES.still240 : LANTERN_MAX_BYTES.still480,
    shape,
    sizePx,
  })))
  return [...stills, { file: LANTERN_SHEET_NAME, framePx: LANTERN_SHEET_FRAME_PX, kind: "lantern-sheet", maxBytes: LANTERN_MAX_BYTES.sheet }]
}

export type LanternTable = {
  boxScale: number
  durationMs: number
  frameCount: number
  frameSize: number
  frames: { index: number, startMs: number }[]
  mouthRatio: number
  sheet: string
  sheetMouthRatio: number
}

const roundToThousandths = (value: number) => Math.round(value * 1000) / 1000

const calculateRatioFromTop = (frame: ExportFrame, y: number) => (frame.size + frame.bottom - y) / frame.size

export const buildLanternTable = (): LanternTable => {
  const frames = buildLanternFrames()
  return {
    boxScale: roundToThousandths(LANTERN_SHEET_FRAME.size / LANTERN_STILL_FRAME.size),
    durationMs: LANTERN_OPEN_DURATION_MS,
    frameCount: frames.length,
    frameSize: LANTERN_SHEET_FRAME_PX,
    frames: frames.map((frame) => ({ index: frame.index, startMs: Math.round(frame.startMs) })),
    mouthRatio: roundToThousandths(calculateRatioFromTop(LANTERN_STILL_FRAME, LANTERN_MOUTH_Y)),
    sheet: LANTERN_SHEET_NAME,
    sheetMouthRatio: roundToThousandths(calculateRatioFromTop(LANTERN_SHEET_FRAME, LANTERN_MOUTH_Y)),
  }
}

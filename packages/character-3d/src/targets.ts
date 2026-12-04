import type { LumiPoseName } from "./poses"

/**
 * 0.85 では `cheer` の 240px が 12KB を超えた。0.8 と並べて 2 倍に拡大しても違いは見えなかった
 */
export const WEBP_QUALITY = 0.8
const STILL_SIZES_PX = [240, 480] as const
export const SHEET_FRAME_PX = 208

export const LUMI_OUTPUT_DIR = "apps/web/public/characters/lumi"

const STILL_POSES: readonly LumiPoseName[] = ["cheer", "idle", "jump"]

const MAX_BYTES = {
  sheet: 130 * 1024,
  still240: 12 * 1024,
  still480: 32 * 1024,
} as const

type StillTarget = {
  file: string
  kind: "still"
  maxBytes: number
  pose: LumiPoseName
  sizePx: (typeof STILL_SIZES_PX)[number]
}

type SheetTarget = {
  file: string
  framePx: number
  kind: "jump-sheet"
  maxBytes: number
}

export type ExportTarget = SheetTarget | StillTarget

const buildStillTargets = (poses: readonly LumiPoseName[]): StillTarget[] => poses.flatMap((pose) => STILL_SIZES_PX.map((sizePx) => ({
  file: `lumi-${pose}-${sizePx}.webp`,
  kind: "still" as const,
  maxBytes: sizePx === 240 ? MAX_BYTES.still240 : MAX_BYTES.still480,
  pose,
  sizePx,
})))

export const JUMP_SHEET_NAME = "lumi-jump-sheet.webp"

const JUMP_SHEET_TARGET: SheetTarget = {
  file: `motion/${JUMP_SHEET_NAME}`,
  framePx: SHEET_FRAME_PX,
  kind: "jump-sheet",
  maxBytes: MAX_BYTES.sheet,
}

export const JUMP_TABLE_FILE = "motion/lumi-jump.json"

export const buildExportTargets = (only: readonly string[] = []): ExportTarget[] => {
  const unknownNames = only.filter((name) => name !== "jump-sheet" && !(STILL_POSES as readonly string[]).includes(name))
  if (unknownNames.length > 0) throw new Error(`--only に書き出し先に無い名前がある: ${unknownNames.join(", ")}`)
  const poses = only.length === 0 ? STILL_POSES : STILL_POSES.filter((pose) => only.includes(pose))
  const sheet = only.length === 0 || only.includes("jump-sheet") ? [JUMP_SHEET_TARGET] : []
  return [...buildStillTargets(poses), ...sheet]
}

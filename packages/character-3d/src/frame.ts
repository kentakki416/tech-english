export const SVG_FRAME_PX = 240
const SVG_FOOT_Y_PX = 208
const UNITS_PER_SVG_PX = 0.01

export type ExportFrame = {
  bottom: number
  size: number
}

export const STILL_FRAME: ExportFrame = {
  bottom: -(SVG_FRAME_PX - SVG_FOOT_Y_PX) * UNITS_PER_SVG_PX,
  size: SVG_FRAME_PX * UNITS_PER_SVG_PX,
}

/**
 * ジャンプで縦に伸びたコマでも触角の先が枠の上で切れないよう、静止画の枠より広げる
 */
export const SHEET_FRAME_SCALE = 1.0833

export const SHEET_FRAME: ExportFrame = {
  bottom: STILL_FRAME.bottom,
  size: Math.round(STILL_FRAME.size * SHEET_FRAME_SCALE * 1000) / 1000,
}

export const CAMERA_ANGLE = { pitch: 0.16, yaw: 0.14 } as const

export const calculateFootRatio = (frame: ExportFrame) => (frame.size + frame.bottom) / frame.size

export const forTesting = {
  SVG_FOOT_Y_PX,
}

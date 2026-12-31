export const LUMI_POSES = [
  "celebrate",
  "cheer",
  "encourage",
  "fly",
  "idle",
  "jump",
  "look-up-left",
  "look-up-right",
  "oops",
  "point",
  "proud",
  "read",
  "sleepy",
  "think",
] as const

export type LumiPose = (typeof LUMI_POSES)[number]

/**
 * ルミの pose の静止画（SVG）の URL を返す
 */
export const buildLumiStillSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}.svg`

/**
 * ルミの pose の動く版（SVG の中の CSS で動く）の URL を返す
 */
export const buildLumiMotionSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}-motion.svg`

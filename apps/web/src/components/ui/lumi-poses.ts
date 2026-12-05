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
  "proud",
  "read",
  "sleepy",
  "think",
] as const

export type LumiPose = (typeof LUMI_POSES)[number]

/**
 * 接地の基準（240 の枠の y = 208）の、枠の高さに対する割合
 */
export const LUMI_GROUND_RATIO = 208 / 240

export const buildLumiStillSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}.svg`

export const buildLumiMotionSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}-motion.svg`

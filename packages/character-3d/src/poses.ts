export type LumiEyes = "happy" | "open"
export type LumiMouth = "open" | "smile"
export type LumiProp = "cheer-lines"

export type LumiPoseValues = {
  /**
   * 肩は z（`armL`・`armR`）で上げてから x で回すので、上げた腕では正の値が頭の後ろに倒れる
   */
  armFwdL: number
  armFwdR: number
  armL: number
  armR: number
  armReachL: number
  armReachR: number
  bodyRoll: number
  bodyYaw: number
  chest: number
  eyes: LumiEyes
  gazeX: number
  gazeY: number
  glow: number
  headPitch: number
  headRoll: number
  mouth: LumiMouth
  props: readonly LumiProp[]
  tuck: number
  wing: number
}

const BASE: LumiPoseValues = {
  armFwdL: 0,
  armFwdR: 0,
  armL: -0.5,
  armR: 0.46,
  armReachL: 1,
  armReachR: 1,
  bodyRoll: 0,
  bodyYaw: 0,
  chest: 1,
  eyes: "open",
  gazeX: 0,
  gazeY: 0,
  glow: 1,
  headPitch: 0,
  headRoll: 0,
  mouth: "smile",
  props: [],
  tuck: 0,
  wing: 0,
}

export const LUMI_POSES = {
  cheer: { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.27, armR: 2.27, armReachL: 1.45, armReachR: 1.45, eyes: "happy", glow: 1.6, mouth: "open", props: ["cheer-lines"], wing: 0.7 },
  idle: BASE,
  jump: { ...BASE, armFwdL: -0.15, armFwdR: -0.15, armL: -2.2, armR: 2.2, armReachL: 1.25, armReachR: 1.25, eyes: "happy", glow: 1.4, mouth: "open", tuck: 1, wing: 1 },
} as const satisfies Record<string, LumiPoseValues>

export type LumiPoseName = keyof typeof LUMI_POSES

export const mixLumiPoses = (from: LumiPoseValues, to: LumiPoseValues, k: number): LumiPoseValues => {
  /**
   * 目・口・小物は間の形が無いので、半分を過ぎたら to に替える
   */
  const picked = k >= 0.5 ? to : from
  const mix = (a: number, b: number) => a + (b - a) * k
  return {
    ...picked,
    armFwdL: mix(from.armFwdL, to.armFwdL),
    armFwdR: mix(from.armFwdR, to.armFwdR),
    armL: mix(from.armL, to.armL),
    armR: mix(from.armR, to.armR),
    armReachL: mix(from.armReachL, to.armReachL),
    armReachR: mix(from.armReachR, to.armReachR),
    bodyRoll: mix(from.bodyRoll, to.bodyRoll),
    bodyYaw: mix(from.bodyYaw, to.bodyYaw),
    chest: mix(from.chest, to.chest),
    gazeX: mix(from.gazeX, to.gazeX),
    gazeY: mix(from.gazeY, to.gazeY),
    glow: mix(from.glow, to.glow),
    headPitch: mix(from.headPitch, to.headPitch),
    headRoll: mix(from.headRoll, to.headRoll),
    tuck: mix(from.tuck, to.tuck),
    wing: mix(from.wing, to.wing),
  }
}

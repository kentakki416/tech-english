import { XP_FLIGHT_END_MS } from "@/features/xp/xp-flight"

/**
 * 完了の区画を出してから、連続日数の明かりが灯り始めるまで。得た XP の粒が札に着き、札がふくらみ終わった後にする
 */
export const STREAK_LAMP_START_MS = XP_FLIGHT_END_MS

/**
 * 明かりが灯り始めてから、日数がめくれ終わるまで。globals.css の streak-day-flip の遅れ（200ms）と長さ（360ms）の和
 */
export const STREAK_LAMP_MS = 560

/**
 * 明かりを灯す回（その日はじめての学習）の、区画の出る順の全部が終わる時刻（C8 の 2 秒以内）。明かりが灯り終えた後にする
 */
export const STREAK_LAMP_COMPLETION_MS = 2000

/**
 * 区画を出してから経った時間（elapsedMs）から、明かりを灯し始めるまでの待ちを返す。灯し始める時刻を過ぎていたら null
 */
export const resolveStreakLampDelay = (elapsedMs: number): number | null =>
  elapsedMs <= STREAK_LAMP_START_MS ? STREAK_LAMP_START_MS - Math.max(0, elapsedMs) : null

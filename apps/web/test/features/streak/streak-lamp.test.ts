import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { resolveStreakLampDelay, STREAK_LAMP_COMPLETION_MS, STREAK_LAMP_MS, STREAK_LAMP_START_MS } from "@/features/streak/streak-lamp"
import { XP_FLIGHT_END_MS } from "@/features/xp/xp-flight"

const GLOBALS_CSS_PATH = resolve(import.meta.dirname, "../../../src/app/globals.css")

/**
 * globals.css の --animate-{name} に書いた、動きの長さと遅れ（ms。遅れが無ければ 0）を読む
 */
const readAnimationTiming = (name: string) => {
  const css = readFileSync(GLOBALS_CSS_PATH, "utf8")
  const match = new RegExp(`--animate-${name}: ${name} (\\d+)ms [^;]*?(?: (\\d+)ms)? both;`).exec(css)
  return { delayMs: Number(match?.[2] ?? 0), durationMs: Number(match?.[1] ?? Number.NaN) }
}

describe("STREAK_LAMP_MS", () => {
  describe("正常系", () => {
    it("globals.css の日数がめくれる動きの遅れと長さの和で、明かりが灯る動きはその間に終わる", () => {
      const dayFlip = readAnimationTiming("streak-day-flip")
      const lampLight = readAnimationTiming("streak-lamp-light")

      expect(dayFlip).toEqual({ delayMs: 200, durationMs: 360 })
      expect(STREAK_LAMP_MS).toBe(dayFlip.delayMs + dayFlip.durationMs)
      expect(lampLight.delayMs + lampLight.durationMs).toBeLessThanOrEqual(STREAK_LAMP_MS)
    })
  })
})

describe("streak-lamp-light（globals.css）", () => {
  describe("正常系", () => {
    it("ふくらむ側の速さの変化は --ease-out-soft と同じ値を、var() でなく値で書く", () => {
      const css = readFileSync(GLOBALS_CSS_PATH, "utf8")
      const easeOutSoft = /--ease-out-soft: ([^;]+);/.exec(css)?.[1]
      const lampLightKeyframes = /@keyframes streak-lamp-light \{[\s\S]*?\n {2}\}/.exec(css)?.[0] ?? ""
      const growingEasing = /animation-timing-function: ([^;]+);/.exec(lampLightKeyframes)?.[1]

      expect(easeOutSoft).toBe("cubic-bezier(0.2, 0.8, 0.2, 1)")
      expect(growingEasing).toBe(easeOutSoft)
    })
  })
})

describe("STREAK_LAMP_START_MS", () => {
  describe("正常系", () => {
    it("得た XP の粒が札に着いて札がふくらみ終わる 1400ms に灯し始める", () => {
      expect(XP_FLIGHT_END_MS).toBe(1400)
      expect(STREAK_LAMP_START_MS).toBe(XP_FLIGHT_END_MS)
    })
  })

  describe("境界値", () => {
    it("灯り終える時刻（1960ms）は、区画の出る順が終わる時刻より前で、出る順は 2 秒以内", () => {
      expect(STREAK_LAMP_START_MS + STREAK_LAMP_MS).toBe(1960)
      expect(STREAK_LAMP_START_MS + STREAK_LAMP_MS).toBeLessThan(STREAK_LAMP_COMPLETION_MS)
      expect(STREAK_LAMP_COMPLETION_MS).toBeLessThanOrEqual(2000)
    })
  })
})

describe("resolveStreakLampDelay", () => {
  describe("正常系", () => {
    it("区画を出した直後なら、灯し始める時刻（1400ms）まで待つ", () => {
      expect(resolveStreakLampDelay(0)).toBe(1400)
    })

    it("連続日数が遅れて分かったときは、区画を出した時刻から数えた残りだけ待つ", () => {
      expect(resolveStreakLampDelay(300)).toBe(1100)
    })
  })

  describe("境界値", () => {
    it("灯し始める時刻ちょうどなら待たずに灯す", () => {
      expect(resolveStreakLampDelay(1400)).toBe(0)
    })

    it("灯し始める時刻を過ぎたら灯す動きにしない（null）", () => {
      expect(resolveStreakLampDelay(1401)).toBeNull()
    })
  })

  describe("異常系", () => {
    it("経った時間が負（時計のずれ）でも、1400ms より長くは待たない", () => {
      expect(resolveStreakLampDelay(-50)).toBe(1400)
    })
  })
})

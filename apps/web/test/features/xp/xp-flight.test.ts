import { buildXpFlightKeyframes, calculateXpFlightParticleDelay, resolveXpFlightDelay } from "@/features/xp/xp-flight"

describe("resolveXpFlightDelay", () => {
  describe("正常系", () => {
    it("区画を出した直後なら、飛ばし始める時刻（820ms）まで待つ", () => {
      expect(resolveXpFlightDelay(0)).toBe(820)
    })

    it("得た XP が遅れて分かったときは、区画を出した時刻から数えた残りだけ待つ", () => {
      expect(resolveXpFlightDelay(300)).toBe(520)
    })
  })

  describe("境界値", () => {
    it("飛ばし始める時刻ちょうどなら待たずに飛ばす", () => {
      expect(resolveXpFlightDelay(820)).toBe(0)
    })

    it("飛ばし始める時刻を過ぎたら飛ばさない（null）", () => {
      expect(resolveXpFlightDelay(821)).toBeNull()
    })
  })

  describe("異常系", () => {
    it("経った時間が負（時計のずれ）でも、820ms より長くは待たない", () => {
      expect(resolveXpFlightDelay(-50)).toBe(820)
    })
  })
})

describe("buildXpFlightKeyframes", () => {
  describe("正常系", () => {
    it("数の中心から出て、札の中心（x・y だけ離れた所）で終わる", () => {
      const keyframes = buildXpFlightKeyframes({ index: 2, x: -180.4, y: -420.6 })

      expect(keyframes[0]).toMatchObject({ offset: 0, opacity: 0, transform: "translate(0px, 0px) scale(0.4)" })
      expect(keyframes.at(-1)).toMatchObject({ offset: 1, transform: "translate(-180px, -421px) scale(0.6)" })
    })

    it("1 つ目の粒は真上へ、ほかの粒は 72 度ずつ違う向きへはじける", () => {
      expect(buildXpFlightKeyframes({ index: 0, x: 0, y: 0 })[1].transform).toBe("translate(0px, -26px) scale(1)")
      expect(buildXpFlightKeyframes({ index: 1, x: 0, y: 0 })[1].transform).toBe("translate(25px, -8px) scale(1)")
    })
  })
})

describe("calculateXpFlightParticleDelay", () => {
  describe("正常系", () => {
    it("粒を 20ms ずつずらして飛び立たせる", () => {
      expect(calculateXpFlightParticleDelay(0)).toBe(0)
      expect(calculateXpFlightParticleDelay(4)).toBe(80)
    })
  })
})

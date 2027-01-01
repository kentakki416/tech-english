import { LEVEL_UP_ANIMATIONS, LEVEL_UP_BURST_MS, LEVEL_UP_DURATION_MS } from "@/features/xp/level-up-motion"

/**
 * keyframes の中で、transform が scale(n) の n が一番大きいキーフレームの offset を返す
 */
const findLargestScaleOffset = (keyframes: Keyframe[]): number | null | undefined => {
  const scaledFrames = keyframes.flatMap((keyframe) => {
    const scale = /^scale\(([\d.]+)\)$/.exec(String(keyframe.transform ?? ""))
    return scale ? [{ offset: keyframe.offset, scale: Number(scale[1]) }] : []
  })
  return scaledFrames.toSorted((first, second) => second.scale - first.scale)[0]?.offset
}

describe("LEVEL_UP_ANIMATIONS", () => {
  describe("正常系", () => {
    it("札は、はじける時刻（LEVEL_UP_BURST_MS）までは縮んで力をため、その後に一番大きくはじける", () => {
      const burstOffset = LEVEL_UP_BURST_MS / LEVEL_UP_ANIMATIONS.chip.options.duration
      const chargeFrame = LEVEL_UP_ANIMATIONS.chip.keyframes.find(keyframe => keyframe.offset === burstOffset)

      expect(chargeFrame?.transform).toBe("scale(0.86, 0.74)")
      expect(findLargestScaleOffset(LEVEL_UP_ANIMATIONS.chip.keyframes)).toBeGreaterThan(burstOffset)
    })

    it("「レベルアップ」の字は、はじける時刻から出す", () => {
      expect(LEVEL_UP_ANIMATIONS.label.options.delay).toBe(LEVEL_UP_BURST_MS)
    })

    it("ナビの HUD の満ちた輪は、はじける時刻に一番濃くなり、最後は消える", () => {
      const { keyframes, options } = LEVEL_UP_ANIMATIONS.ringFill
      const fullFrame = keyframes.find(keyframe => keyframe.opacity === 1)

      expect((fullFrame?.offset ?? 0) * options.duration).toBe(LEVEL_UP_BURST_MS)
      expect(keyframes.at(-1)?.opacity).toBe(0)
    })

    it("どの動きも、演出の全部が終わる時刻（節目の扱いの 2 秒以内）より前に終わる", () => {
      expect(LEVEL_UP_DURATION_MS).toBeLessThanOrEqual(2000)
      for (const { options } of Object.values(LEVEL_UP_ANIMATIONS)) {
        expect(("delay" in options ? options.delay : 0) + options.duration).toBeLessThanOrEqual(LEVEL_UP_DURATION_MS)
      }
    })

    it("動かすのは transform と opacity だけ", () => {
      for (const { keyframes } of Object.values(LEVEL_UP_ANIMATIONS)) {
        for (const keyframe of keyframes) {
          expect(Object.keys(keyframe).filter(key => !["easing", "offset", "opacity", "transform"].includes(key))).toEqual([])
        }
      }
    })
  })
})

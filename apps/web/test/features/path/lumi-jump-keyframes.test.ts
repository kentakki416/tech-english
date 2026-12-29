import {
  buildLumiJumpKeyframes,
  buildTileLandingKeyframes,
  calculateJumpVector,
  calculateLumiJumpRise,
  LUMI_JUMP_MS,
  LUMI_LANDING_MS,
  LUMI_TAKEOFF_MS,
  TILE_LANDING_SINK_MS,
  TILE_LANDING_SINK_PX,
} from "@/features/path/lumi-jump-keyframes"

const DOWNWARD = { dx: 70, dy: 125, lift: 100 }

/**
 * keyframe の offset を小数第 4 位に丸める（無ければ NaN）
 */
const roundOffset = (offset: number | null | undefined): number => Number(offset?.toFixed(4))

describe("calculateJumpVector", () => {
  describe("正常系", () => {
    it("下のマスへ跳ぶときは、始点（高いほう）より 40px 上が頂点になるよう、直線の 48% の点から 100px 持ち上げる", () => {
      expect(calculateJumpVector({ from: { x: 210, y: 100 }, to: { x: 280, y: 225 } })).toEqual(DOWNWARD)
    })

    it("上のマスへ跳ぶときは、終点（高いほう）より 40px 上が頂点", () => {
      expect(calculateJumpVector({ from: { x: 280, y: 225 }, to: { x: 210, y: 100 } })).toEqual({ dx: -70, dy: -125, lift: 105 })
    })

    it("ユニットをまたいで HIGHEST_JUMP_DY（151px）より大きく下りる（dy 366）ときは、持ち上げを 151px の跳びと同じ 112.48px にする", () => {
      const vector = calculateJumpVector({ from: { x: 0, y: 0 }, to: { x: 0, y: 366 } })
      expect(vector.dy).toBe(366)
      expect(vector.lift).toBeCloseTo(112.48, 2)
    })
  })

  describe("境界値", () => {
    it("その場で跳ぶ（パスの最後）は横に動かず 40px 上がる", () => {
      expect(calculateJumpVector({ from: { x: 136, y: 600 }, to: { x: 136, y: 600 } })).toEqual({ dx: 0, dy: 0, lift: 40 })
    })
  })
})

describe("buildLumiJumpKeyframes", () => {
  const keyframes = buildLumiJumpKeyframes(DOWNWARD)

  describe("正常系", () => {
    it("960ms の時計で、踏み切りは 0.1667（160ms）、着地は 0.7083（680ms）", () => {
      expect(LUMI_JUMP_MS).toBe(960)
      expect(roundOffset(LUMI_TAKEOFF_MS / LUMI_JUMP_MS)).toBe(0.1667)
      expect(roundOffset(LUMI_LANDING_MS / LUMI_JUMP_MS)).toBe(0.7083)
      expect(keyframes.mover.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "translate(0px, 0px)"],
        [0.1667, "translate(0px, 0px)"],
        [0.7083, "translate(70px, 125px)"],
        [1, "translate(70px, 125px)"],
      ])
    })

    it("伸び縮みは足元を支点に、ため・踏み切り・飛ぶ・着地の値になる", () => {
      expect(keyframes.squash.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "scale(1, 1)"],
        [0.1667, "scale(1.12, 0.84)"],
        [0.3021, "scale(0.92, 1.1)"],
        [0.4917, "scale(1, 1)"],
        [0.7083, "scale(0.96, 1.05)"],
        [0.7813, "scale(1.12, 0.86)"],
        [0.8892, "scale(0.98, 1.04)"],
        [1, "scale(1, 1)"],
      ])
    })

    it("伸び縮みの曲線は、ためが立ち上がりの遅い曲線、飛ぶ区間が ease-in-out、着地から ease-out-soft", () => {
      expect(keyframes.squash.map(({ easing }) => easing)).toEqual([
        "cubic-bezier(0.3, 0, 0.6, 1)",
        "cubic-bezier(0.42, 0, 0.58, 1)",
        "cubic-bezier(0.42, 0, 0.58, 1)",
        "cubic-bezier(0.42, 0, 0.58, 1)",
        "cubic-bezier(0.2, 0.8, 0.2, 1)",
        "cubic-bezier(0.2, 0.8, 0.2, 1)",
        "cubic-bezier(0.2, 0.8, 0.2, 1)",
        undefined,
      ])
    })

    it("idle と jump の不透明度は、踏み切りと着地の同じ offset に 2 つの値を置いて段で切り替わる", () => {
      expect(keyframes.idle.map(({ offset, opacity }) => [roundOffset(offset), opacity])).toEqual([
        [0, 1], [0.1667, 1], [0.1667, 0], [0.7083, 0], [0.7083, 1], [1, 1],
      ])
      expect(keyframes.jump.map(({ offset, opacity }) => [roundOffset(offset), opacity])).toEqual([
        [0, 0], [0.1667, 0], [0.1667, 1], [0.7083, 1], [0.7083, 0], [1, 0],
      ])
    })

    it("弧と影は飛ぶ区間の 48%（0.4267）で最大になる", () => {
      expect(keyframes.hop.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "translateY(0px)"],
        [0.1667, "translateY(0px)"],
        [0.4267, "translateY(-100px)"],
        [0.7083, "translateY(0px)"],
        [1, "translateY(0px)"],
      ])
      expect(keyframes.shadow[2]).toEqual({ offset: expect.closeTo(0.4267, 4), opacity: 0.35, transform: "scale(0.45)" })
    })
  })

  describe("境界値", () => {
    it("どの要素も offset が 0 から始まり、減らずに 1 で終わる", () => {
      for (const frames of Object.values(keyframes)) {
        const offsets = frames.map(({ offset }) => offset ?? Number.NaN)
        expect(offsets[0]).toBe(0)
        expect(offsets.at(-1)).toBe(1)
        expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
      }
    })

    it("その場で跳ぶときは移動せず、弧だけ 40px 上がる", () => {
      const inPlace = buildLumiJumpKeyframes({ dx: 0, dy: 0, lift: 40 })
      expect(new Set(inPlace.mover.map(({ transform }) => transform))).toEqual(new Set(["translate(0px, 0px)"]))
      expect(inPlace.hop[2].transform).toBe("translateY(-40px)")
    })
  })
})

describe("calculateLumiJumpRise", () => {
  /**
   * 足（伸び縮みの支点）から絵の上端まで。84px の絵の上から 86.67%
   */
  const HEAD_HEIGHT = 72.8

  describe("正常系", () => {
    it("下のマスへ跳ぶ（dy 125・lift 100）と、上がりが横と縦の移動より先に進むので、弧だけで始点の 73.9px 上まで上がる", () => {
      expect(calculateLumiJumpRise({ headHeight: 0, keyframes: buildLumiJumpKeyframes(DOWNWARD) })).toBeCloseTo(73.9, 1)
    })

    it("伸び（scaleY 1.1）で足を支点に上端が上がる分を足すと 81.2px（375px の録画の実測は 82px）", () => {
      expect(calculateLumiJumpRise({ headHeight: HEAD_HEIGHT, keyframes: buildLumiJumpKeyframes(DOWNWARD) })).toBeCloseTo(81.2, 1)
    })

    it("報酬のマス（足の位置が 26px 下）へ跳ぶ（dy 151）と 89.2px", () => {
      const toReward = calculateJumpVector({ from: { x: 0, y: 0 }, to: { x: 0, y: 151 } })
      expect(calculateLumiJumpRise({ headHeight: HEAD_HEIGHT, keyframes: buildLumiJumpKeyframes(toReward) })).toBeCloseTo(89.2, 1)
    })

    it("ユニットをまたぐ跳び（dy 366）は、ユニットの中で最も高い報酬のマスへの跳び（89.2px）より上がらない", () => {
      const acrossUnits = calculateJumpVector({ from: { x: 0, y: 0 }, to: { x: 0, y: 366 } })
      expect(calculateLumiJumpRise({ headHeight: HEAD_HEIGHT, keyframes: buildLumiJumpKeyframes(acrossUnits) })).toBeLessThan(89.2)
    })
  })

  describe("境界値", () => {
    it("その場で跳ぶときは、弧の頂点の 40px がそのまま最高点", () => {
      expect(calculateLumiJumpRise({ headHeight: 0, keyframes: buildLumiJumpKeyframes({ dx: 0, dy: 0, lift: 40 }) })).toBeCloseTo(40, 1)
    })
  })
})

describe("buildTileLandingKeyframes", () => {
  const { floorShadow, sink } = buildTileLandingKeyframes()

  describe("正常系", () => {
    it("マスとルミの層は 80ms（260ms の時計の offset 0.3077）で ease-out に 4px 沈み、ease-back で少し行き過ぎて元の位置へ戻る", () => {
      expect(sink).toEqual([
        { easing: "ease-out", offset: 0, transform: "translateY(0px)" },
        { easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", offset: expect.closeTo(0.3077, 4), transform: "translateY(4px)" },
        { offset: 1, transform: "translateY(0px)" },
      ])
    })

    it("床の影は、どの keyframe でもマスと同じ時刻・同じ曲線で逆向きに同じ量動き、床に残る", () => {
      expect(floorShadow).toEqual(sink.map(frame => ({ ...frame, transform: frame.transform === "translateY(0px)" ? frame.transform : "translateY(-4px)" })))
    })
  })

  describe("境界値", () => {
    it("着地（680ms）から沈んで戻り終わる（940ms）までが、跳ぶ時計（960ms）の中に収まり、演出の長さを延ばさない", () => {
      expect(LUMI_LANDING_MS + TILE_LANDING_SINK_MS).toBeLessThanOrEqual(LUMI_JUMP_MS)
    })

    it("沈む深さは 3〜4px（マスの壁 12px より浅く、押したときと見分けられる）", () => {
      expect(TILE_LANDING_SINK_PX).toBeGreaterThanOrEqual(3)
      expect(TILE_LANDING_SINK_PX).toBeLessThanOrEqual(4)
    })
  })
})

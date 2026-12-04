import { buildLanternFrames, forTesting, LANTERN_CLOSED, LANTERN_OPEN_DURATION_MS, LANTERN_OPENED, resolveLanternState } from "../src/lantern/lantern-frames"

const { LANTERN_FRAME_COUNT, LANTERN_PEAK } = forTesting

describe("buildLanternFrames", () => {
  const frames = buildLanternFrames()

  describe("正常系", () => {
    it("18 コマ・15 コマ / 秒で、1200ms で開き切る", () => {
      expect(LANTERN_FRAME_COUNT).toBe(18)
      expect(LANTERN_OPEN_DURATION_MS).toBe(1200)
      expect(frames).toHaveLength(18)
      frames.forEach((frame) => expect(frame.durationMs).toBeCloseTo(1000 / 15))
    })

    it("各コマを区間の真ん中の時刻で描く", () => {
      expect(frames[0].sampleMs).toBeCloseTo(33.3, 1)
      expect(frames[17].sampleMs).toBeCloseTo(1166.7, 1)
    })
  })
})

describe("resolveLanternState", () => {
  describe("正常系", () => {
    it("始まる前は閉じた形、1200ms 以降は開いた形（静止画と同じ）", () => {
      expect(resolveLanternState(0)).toEqual(LANTERN_CLOSED)
      expect(resolveLanternState(1200)).toEqual(LANTERN_OPENED)
    })

    it("ため（0〜180ms）の間は屋根が外れず、本体が縦につぶれる", () => {
      const state = resolveLanternState(150)
      expect(state.roofY).toBe(0)
      expect(state.bodyScaleY).toBeLessThan(1)
    })

    it("屋根は 560ms に一番上まで外れ、光の柱が出ている", () => {
      const state = resolveLanternState(560)
      expect(state.roofY).toBeCloseTo(LANTERN_PEAK.roofY)
      expect(state.beamOpacity).toBeCloseTo(LANTERN_PEAK.beamOpacity)
    })

    it("骨は 620ms、中の光は 700ms までに開いた形になる", () => {
      expect(resolveLanternState(620).ribAngle).toBeCloseTo(LANTERN_OPENED.ribAngle)
      expect(resolveLanternState(700).coreY).toBeCloseTo(LANTERN_OPENED.coreY)
    })

    it("屋根は光の柱の中を上がりながら 960ms までに縮んで消える", () => {
      expect(resolveLanternState(600).roofScale).toBe(1)
      expect(resolveLanternState(960).roofScale).toBe(0)
    })

    it("最後のコマは開いた形の静止画とほぼ同じ（シートから静止画に替えても跳ばない）", () => {
      const last = resolveLanternState(buildLanternFrames()[17].sampleMs)
      expect(last.roofScale).toBe(0)
      expect(last.beamOpacity).toBeCloseTo(0, 2)
      expect(last.coreY).toBeCloseTo(LANTERN_OPENED.coreY)
    })

    it("屋根は上と奥へ外れ、左右には動かない（籠が左右どちらのマスでも同じシートを使う）", () => {
      expect(LANTERN_PEAK.roofY).toBeGreaterThan(0)
      expect(LANTERN_PEAK.roofZ).toBeLessThan(0)
      expect(Object.keys(LANTERN_OPENED)).not.toContain("roofX")
    })
  })
})

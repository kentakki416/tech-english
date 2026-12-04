import { buildJumpFrames, JUMP_DURATION_MS, JUMP_LANDING_FRAME, JUMP_TAKEOFF_FRAME, resolveJumpFrameState } from "../src/jump-frames"

describe("buildJumpFrames", () => {
  const frames = buildJumpFrames()

  describe("正常系", () => {
    it("15 コマで、960ms で終わる", () => {
      expect(frames).toHaveLength(15)
      expect(JUMP_DURATION_MS).toBe(960)
      const last = frames[frames.length - 1]
      expect(last.startMs + last.durationMs).toBeCloseTo(960)
    })

    it("踏み切りがコマ 3 の始まり（160ms）、着地がコマ 11 の始まり（680ms）", () => {
      expect(JUMP_TAKEOFF_FRAME).toBe(3)
      expect(JUMP_LANDING_FRAME).toBe(11)
      expect(frames[JUMP_TAKEOFF_FRAME].startMs).toBe(160)
      expect(frames[JUMP_LANDING_FRAME].startMs).toBe(680)
    })

    it("始まりの時刻が学習パスの演出の表と一致する", () => {
      expect(frames.map((frame) => Math.round(frame.startMs))).toEqual([0, 53, 107, 160, 225, 290, 355, 420, 485, 550, 615, 680, 750, 820, 890])
    })

    it("各コマを区間の真ん中の時刻で描く", () => {
      frames.forEach((frame) => expect(frame.sampleMs).toBeCloseTo(frame.startMs + frame.durationMs / 2))
    })
  })
})

describe("resolveJumpFrameState", () => {
  const frames = buildJumpFrames()
  const states = frames.map(resolveJumpFrameState)

  describe("正常系", () => {
    it("ためのコマは待機の顔でつぶれる", () => {
      states.slice(0, JUMP_TAKEOFF_FRAME).forEach((state) => {
        expect(state.pose.eyes).toBe("open")
        expect(state.squash[1]).toBeLessThan(1)
      })
    })

    it("踏み切りのコマからジャンプの顔になる", () => {
      expect(states[JUMP_TAKEOFF_FRAME].pose.eyes).toBe("happy")
    })

    it("飛んでいる間は羽を交互に上げ下げする", () => {
      const flaps = states.slice(JUMP_TAKEOFF_FRAME, JUMP_LANDING_FRAME).map((state) => Math.sign(state.wingFlap))
      expect(flaps).toEqual([1, -1, 1, -1, 1, -1, 1, -1])
    })

    it("着地のコマはまだジャンプの顔で、その後は待機に戻る", () => {
      expect(states[JUMP_LANDING_FRAME].pose.eyes).toBe("happy")
      states.slice(JUMP_LANDING_FRAME + 1).forEach((state) => expect(state.pose.eyes).toBe("open"))
      expect(states[states.length - 1].squash[0]).toBeCloseTo(1, 1)
    })
  })
})

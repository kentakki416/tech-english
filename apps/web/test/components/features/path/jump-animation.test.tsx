import { render, screen } from "@testing-library/react"

import { playJumpStep } from "@/components/features/path/jump-animation"
import { buildTileLandingKeyframes, LUMI_JUMP_MS, LUMI_LANDING_MS, TILE_LANDING_SINK_MS } from "@/features/path/lumi-jump-keyframes"

type AnimateCall = {
  animation: { cancel: ReturnType<typeof vi.fn>, startTime: CSSNumberish | null }
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
  target: Element
}

/**
 * 跳び始めの時刻（document.timeline.currentTime）
 */
const JUMP_START_TIME = 1000

describe("playJumpStep", () => {
  const animateCalls: AnimateCall[] = []
  let playState: AnimationPlayState = "running"

  /**
   * jsdom に Web Animations が無いので、すぐ終わる動きに差し替え、作った動き（どの要素に・どの keyframes で・いつ始めたか）を記録する
   */
  beforeEach(() => {
    animateCalls.length = 0
    playState = "running"
    Object.defineProperty(Element.prototype, "animate", {
      configurable: true,
      value: function (this: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
        const animation = { cancel: vi.fn(), finish: vi.fn(), finished: Promise.resolve(), playState, startTime: null }
        animateCalls.push({ animation, keyframes, options, target: this })
        return animation
      },
    })
    Object.defineProperty(document, "timeline", { configurable: true, value: { currentTime: JUMP_START_TIME } })
  })

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate")
    Reflect.deleteProperty(document, "timeline")
  })

  /**
   * 跳ぶ元のマス（from）と着くマス（to）と床の光の輪とルミの部品だけを持つボードを描き、ボードと着くマスと光の輪とルミの層と動かす箱を返す
   */
  const renderBoard = () => {
    render(
      <div data-testid="board">
        <span data-lumi-part="glow" data-testid="glow" />
        <button data-tile-key="from" type="button" />
        <button data-tile-key="to" type="button" />
        <div data-lumi-part="layer" data-testid="lumi-layer">
          <div data-lumi-part="mover" data-testid="mover">
            <span data-lumi-part="shadow" />
            <div data-lumi-part="hop">
              <div data-lumi-part="squash">
                <span data-lumi-part="idle" />
              </div>
            </div>
          </div>
        </div>
      </div>,
    )
    const board = screen.getByTestId("board")
    return { board, glow: screen.getByTestId("glow"), lumiLayer: screen.getByTestId("lumi-layer"), mover: screen.getByTestId("mover"), toTile: board.querySelector("[data-tile-key='to']") }
  }

  /**
   * 1 歩（from から to へ跳ぶ）を最後まで動かす
   */
  const playStep = async (board: HTMLElement) =>
    playJumpStep({
      board,
      callbacks: { onLand: vi.fn(), onSettle: vi.fn(), onTakeoff: vi.fn() },
      step: { completesUnitKey: null, fromTileKey: "from", isInPlace: false, toTileKey: "to" },
    })

  describe("正常系", () => {
    it("着地の時刻（跳び始めの 680ms 後）から、着いたマスとルミの層を同じ動きで沈めて戻し、マスの床の影（after）は逆向きに動かす", async () => {
      const { board, lumiLayer, toTile } = renderBoard()

      await playStep(board)

      const { floorShadow, sink } = buildTileLandingKeyframes()
      const landingStartTime = JUMP_START_TIME + LUMI_LANDING_MS
      expect(animateCalls.filter(call => call.target === toTile)).toEqual([
        { animation: expect.objectContaining({ startTime: landingStartTime }), keyframes: sink, options: { duration: TILE_LANDING_SINK_MS }, target: toTile },
        { animation: expect.objectContaining({ startTime: landingStartTime }), keyframes: floorShadow, options: { duration: TILE_LANDING_SINK_MS, pseudoElement: "::after" }, target: toTile },
      ])
      expect(animateCalls.filter(call => call.target === lumiLayer && call.options.duration === TILE_LANDING_SINK_MS)).toEqual([
        { animation: expect.objectContaining({ startTime: landingStartTime }), keyframes: sink, options: { duration: TILE_LANDING_SINK_MS }, target: lumiLayer },
      ])
    })
  })

  describe("床の光の輪", () => {
    it("ルミの動かす箱と同じ keyframes・時間・開始の時刻で次のマスへ滑らせ、跳ねる弧（hop）は付けない", async () => {
      const { board, glow, mover } = renderBoard()

      await playStep(board)

      const moverCall = animateCalls.find(call => call.target === mover && call.options.duration === LUMI_JUMP_MS)
      expect(animateCalls.filter(call => call.target === glow)).toEqual([
        { animation: expect.objectContaining({ startTime: JUMP_START_TIME }), keyframes: moverCall?.keyframes, options: { duration: LUMI_JUMP_MS, fill: "forwards" }, target: glow },
      ])
    })

    it("跳び終えたら、ルミの部品と一緒に光の輪の動きも外す", async () => {
      const { board, glow } = renderBoard()

      await playStep(board)

      expect(animateCalls.find(call => call.target === glow)?.animation.cancel).toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("床の光の輪が無くても、ルミは同じに跳ぶ", async () => {
      const { board, glow, mover } = renderBoard()
      glow.remove()

      await playStep(board)

      expect(animateCalls.filter(call => call.target === mover && call.options.duration === LUMI_JUMP_MS)).toHaveLength(1)
    })

    it("演出を飛ばして跳ぶ時計が終わっているときは、着いたマスもルミの層も沈めない", async () => {
      const { board, lumiLayer, toTile } = renderBoard()
      playState = "finished"

      await playStep(board)

      expect(animateCalls.filter(call => call.target === toTile)).toEqual([])
      expect(animateCalls.filter(call => call.target === lumiLayer).map(call => call.options.duration)).not.toContain(TILE_LANDING_SINK_MS)
    })
  })
})

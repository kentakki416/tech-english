import { createHudHold } from "@/components/features/navigation/hud-hold"

/**
 * 画面に描かれているか（getClientRects の数）だけを持つ、札の要素の代わり
 */
const buildChipElement = (isShown: boolean) => ({ getClientRects: () => (isShown ? [{}] : []) }) as unknown as HTMLElement

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["performance"] })
})

afterEach(() => {
  vi.useRealTimers()
})

describe("createHudHold", () => {
  describe("正常系", () => {
    it("覚えた札のうち、画面に描かれているもの（display: none の中に無いもの）を飛ぶ先にする", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(false))
      const shownChip = buildChipElement(true)
      hudHold.registerChip(shownChip)

      expect(hudHold.findShownChip()).toBe(shownChip)
    })

    it("止めたときと解いたときに、購読した札へ知らせる", () => {
      const hudHold = createHudHold()
      const listener = vi.fn()
      hudHold.subscribe(listener)

      hudHold.hold()
      expect(hudHold.isHeld()).toBe(true)
      hudHold.release()

      expect(listener).toHaveBeenCalledTimes(2)
      expect(hudHold.isHeld()).toBe(false)
    })

    it("着いた印は、立ててから 5 秒以内に 1 回だけ受け取れる", () => {
      const hudHold = createHudHold()

      hudHold.markLanded()
      vi.advanceTimersByTime(5000)

      expect(hudHold.consumeLanding()).toBe(true)
      expect(hudHold.consumeLanding()).toBe(false)
    })
  })

  describe("異常系", () => {
    it("止めていないときに解いても、止めているときにもう一度止めても知らせない", () => {
      const hudHold = createHudHold()
      const listener = vi.fn()
      hudHold.subscribe(listener)

      hudHold.release()
      hudHold.hold()
      hudHold.hold()

      expect(listener).toHaveBeenCalledTimes(1)
    })

    it("描かれている札が無ければ、飛ぶ先は null", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(false))

      expect(hudHold.findShownChip()).toBeNull()
    })

    it("着いた印は、立ててから 5 秒を過ぎると受け取れない", () => {
      const hudHold = createHudHold()

      hudHold.markLanded()
      vi.advanceTimersByTime(5001)

      expect(hudHold.consumeLanding()).toBe(false)
    })

    it("着いた印は、次に止めたときに消える", () => {
      const hudHold = createHudHold()

      hudHold.markLanded()
      hudHold.hold()

      expect(hudHold.consumeLanding()).toBe(false)
    })

    it("印を立てていなければ受け取れない", () => {
      expect(createHudHold().consumeLanding()).toBe(false)
    })
  })
})

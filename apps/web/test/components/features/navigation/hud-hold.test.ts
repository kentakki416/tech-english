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

    it("着いてから 5 秒のうちに札に出す値が替わったら、画面に描かれた札を渡して 1 回だけ知らせる", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(false))
      const shownChip = buildChipElement(true)
      hudHold.registerChip(shownChip)
      const onShownValueChange = vi.fn()

      hudHold.markLanded(onShownValueChange)
      vi.advanceTimersByTime(5000)
      hudHold.notifyShownValueChange()
      hudHold.notifyShownValueChange()

      expect(onShownValueChange).toHaveBeenCalledTimes(1)
      expect(onShownValueChange).toHaveBeenCalledWith(shownChip)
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

    it("着いてから 5 秒を過ぎて札に出す値が替わっても知らせない", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(true))
      const onShownValueChange = vi.fn()

      hudHold.markLanded(onShownValueChange)
      vi.advanceTimersByTime(5001)
      hudHold.notifyShownValueChange()

      expect(onShownValueChange).not.toHaveBeenCalled()
    })

    it("着いた後にもう一度止めたら、その後に値が替わっても前の着いたことは知らせない", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(true))
      const onShownValueChange = vi.fn()

      hudHold.markLanded(onShownValueChange)
      hudHold.hold()
      hudHold.notifyShownValueChange()

      expect(onShownValueChange).not.toHaveBeenCalled()
    })

    it("画面に描かれた札が無ければ、値が替わっても知らせない", () => {
      const hudHold = createHudHold()
      hudHold.registerChip(buildChipElement(false))
      const onShownValueChange = vi.fn()

      hudHold.markLanded(onShownValueChange)
      hudHold.notifyShownValueChange()

      expect(onShownValueChange).not.toHaveBeenCalled()
    })
  })
})

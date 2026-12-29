import { act, render, screen } from "@testing-library/react"

import { createHudHold, xpHudHold } from "@/components/features/xp/hud-hold"
import { HudXpChip } from "@/components/features/xp/HudXpChip"

const LEVEL_BEFORE = { current: 1, progress_xp: 17, remaining_xp: 3 }
const LEVEL_AFTER = { current: 2, progress_xp: 6, remaining_xp: 24 }

/**
 * 画面に描かれているか（getClientRects の数）だけを持つ、札の要素の代わり
 */
const buildChipElement = (isShown: boolean) => ({ getClientRects: () => (isShown ? [{}] : []) }) as unknown as HTMLElement

afterEach(() => {
  act(() => xpHudHold.release())
})

describe("HudXpChip", () => {
  describe("正常系", () => {
    it("止めていなければ、新しい累計とレベルをそのまま出す", () => {
      const { rerender } = render(<HudXpChip level={LEVEL_BEFORE} total={17} />)

      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)

      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
    })

    it("止めている間に新しい値が来ても前の累計とレベルのまま出し、解いたら新しい値に替える", () => {
      const { rerender } = render(<HudXpChip level={LEVEL_BEFORE} total={17} />)

      act(() => xpHudHold.hold())
      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)
      expect(screen.getByText("累計 17 XP、レベル 1、次のレベルまで 3 XP")).toBeTruthy()

      act(() => xpHudHold.release())
      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
    })

    it("描いた札の要素を、粒が飛ぶ先として覚え、外したら忘れる", () => {
      const { container, unmount } = render(<HudXpChip level={LEVEL_BEFORE} total={17} />)
      const chip = container.firstElementChild as HTMLElement
      chip.getClientRects = () => [{}] as unknown as DOMRectList

      expect(xpHudHold.findShownChip()).toBe(chip)

      unmount()
      expect(xpHudHold.findShownChip()).toBeNull()
    })
  })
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
      hudHold.release()

      expect(listener).toHaveBeenCalledTimes(2)
      expect(hudHold.readIsHeld()).toBe(false)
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
  })
})

import { act, render, screen } from "@testing-library/react"

import { HudXpChip } from "@/components/features/xp/HudXpChip"
import { levelHudHold } from "@/components/features/xp/level-hud-hold"
import { xpHudHold } from "@/components/features/xp/xp-hud-hold"

const LEVEL_BEFORE = { current: 1, progress_xp: 17, remaining_xp: 3 }
const LEVEL_AFTER = { current: 2, progress_xp: 6, remaining_xp: 24 }

const onShownValueChange = vi.fn()

/**
 * 前の累計（17 XP・レベル 1）で札を描き、画面に描かれた札として飛ぶ先に覚えさせる。描いた札の要素と rerender を返す
 */
const renderShownChip = () => {
  const view = render(<HudXpChip level={LEVEL_BEFORE} total={17} />)
  const chip = view.container.firstElementChild as HTMLElement
  chip.getClientRects = () => [{}] as unknown as DOMRectList
  return { chip, rerender: view.rerender }
}

beforeEach(() => {
  onShownValueChange.mockClear()
})

// 止めて解き、テストで覚えさせた着いたことも忘れさせる
afterEach(() => {
  act(() => {
    for (const hudHold of [xpHudHold, levelHudHold]) {
      hudHold.hold()
      hudHold.release()
    }
  })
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

    it("着いたことを覚えさせて解いたときに新しい値が届いていれば、解いたときに新しい値にして、描かれた札で知らせる", () => {
      const { chip, rerender } = renderShownChip()
      act(() => xpHudHold.hold())
      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)

      act(() => {
        xpHudHold.markLanded(onShownValueChange)
        xpHudHold.release()
      })

      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
      expect(onShownValueChange).toHaveBeenCalledTimes(1)
      expect(onShownValueChange).toHaveBeenCalledWith(chip)
    })

    it("着いたことを覚えさせて解いた後に新しい値が届いたら、届いたときに新しい値にして、描かれた札で知らせる", () => {
      const { chip, rerender } = renderShownChip()
      act(() => xpHudHold.hold())

      act(() => {
        xpHudHold.markLanded(onShownValueChange)
        xpHudHold.release()
      })
      expect(screen.getByText("累計 17 XP、レベル 1、次のレベルまで 3 XP")).toBeTruthy()
      expect(onShownValueChange).not.toHaveBeenCalled()

      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)
      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
      expect(onShownValueChange).toHaveBeenCalledWith(chip)
    })

    it("レベルを止めている間は、XP の止めを解いても累計だけを新しい値にし、レベルの止めを解いたらレベルも新しい値に替える", () => {
      const { rerender } = render(<HudXpChip level={LEVEL_BEFORE} total={17} />)
      act(() => {
        xpHudHold.hold()
        levelHudHold.hold()
      })
      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)

      act(() => xpHudHold.release())
      expect(screen.getByText("累計 26 XP、レベル 1、次のレベルまで 3 XP")).toBeTruthy()

      act(() => levelHudHold.release())
      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
    })

    it("描いた札の要素をレベルの入れ物にも覚えさせ、着いたことを覚えさせてレベルの止めを解くと、レベルが替わったときに描かれた札で知らせる", () => {
      const { chip, rerender } = renderShownChip()
      expect(levelHudHold.findShownChip()).toBe(chip)
      act(() => levelHudHold.hold())
      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)

      act(() => {
        levelHudHold.markLanded(onShownValueChange)
        levelHudHold.release()
      })

      expect(onShownValueChange).toHaveBeenCalledTimes(1)
      expect(onShownValueChange).toHaveBeenCalledWith(chip)
    })
  })

  describe("異常系", () => {
    it("着いたことを覚えさせていなければ、解いて新しい値に替わっても知らせない", () => {
      const { rerender } = renderShownChip()
      act(() => xpHudHold.hold())
      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)

      act(() => xpHudHold.release())

      expect(screen.getByText("累計 26 XP、レベル 2、次のレベルまで 24 XP")).toBeTruthy()
      expect(onShownValueChange).not.toHaveBeenCalled()
    })

    it("レベルの入れ物に着いたことを覚えさせても、レベルが替わらず累計だけが替わったときは知らせない", () => {
      const { rerender } = renderShownChip()
      act(() => levelHudHold.markLanded(onShownValueChange))

      rerender(<HudXpChip level={LEVEL_BEFORE} total={19} />)

      expect(onShownValueChange).not.toHaveBeenCalled()
    })

    it("着いたことを知らせるのは、値が替わった 1 回だけ", () => {
      const { rerender } = renderShownChip()
      act(() => xpHudHold.markLanded(onShownValueChange))

      rerender(<HudXpChip level={LEVEL_AFTER} total={26} />)
      rerender(<HudXpChip level={LEVEL_AFTER} total={30} />)

      expect(onShownValueChange).toHaveBeenCalledTimes(1)
    })
  })
})

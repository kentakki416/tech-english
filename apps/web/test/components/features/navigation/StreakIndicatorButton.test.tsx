import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { StreakIndicatorButton } from "@/components/features/navigation/StreakIndicatorButton"
import { streakHudHold } from "@/components/features/streak/streak-hud-hold"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

const BUTTON_NAME = "連続学習 0 日。今日はまだ学習していません。救済はありません"

/**
 * 連続 0 日で救済を持っていない（上限 2）印を、上のバーの置き方で描く
 */
const renderButton = () => render(<StreakIndicatorButton current={0} hasStudiedToday={false} layout="top" rescues={{ available: 0, earnIntervalDays: 7, max: 2 }} />)

/**
 * 連続 current 日の札を、今日学習したか（hasStudiedToday）と救済の上限 2 で、上のバーの置き方で描く要素を作る
 */
const buildButton = (current: number, hasStudiedToday: boolean) => (
  <StreakIndicatorButton current={current} hasStudiedToday={hasStudiedToday} layout="top" rescues={{ available: 0, earnIntervalDays: 7, max: 2 }} />
)

const onShownValueChange = vi.fn()

describe("StreakIndicatorButton", () => {
  beforeEach(() => {
    pathname.current = "/"
    onShownValueChange.mockClear()
  })

  // 止めて解き、テストで覚えさせた着いたことも忘れさせる
  afterEach(() => {
    act(() => {
      streakHudHold.hold()
      streakHudHold.release()
    })
  })

  describe("正常系", () => {
    it("押すと救済の残りとしくみの説明を開き、もう一度押すと閉じる", async () => {
      const user = userEvent.setup()
      renderButton()

      const button = screen.getByRole("button", { name: BUTTON_NAME })
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()

      await user.click(button)
      expect(button.getAttribute("aria-expanded")).toBe("true")
      const explanation = document.getElementById(button.getAttribute("aria-controls") ?? "")
      expect(explanation?.textContent).toContain("救済はありません")
      expect(explanation?.textContent).toContain("2 つまで持てます")

      await user.click(button)
      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()
    })

    it("Esc で閉じて印にフォーカスを戻す", async () => {
      const user = userEvent.setup()
      renderButton()

      await user.tab()
      await user.keyboard("{Enter}")
      await user.keyboard("{Escape}")

      const button = screen.getByRole("button", { name: BUTTON_NAME })
      expect(button.getAttribute("aria-expanded")).toBe("false")
      expect(button).toBe(document.activeElement)
    })

    it("外を押すと閉じる", async () => {
      const user = userEvent.setup()
      renderButton()

      await user.click(screen.getByRole("button", { name: BUTTON_NAME }))
      await user.click(document.body)

      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()
    })

    it("ページが移ったら閉じる", async () => {
      const user = userEvent.setup()
      const { rerender } = renderButton()

      await user.click(screen.getByRole("button", { name: BUTTON_NAME }))
      pathname.current = "/progress"
      rerender(<StreakIndicatorButton current={0} hasStudiedToday={false} layout="top" rescues={{ available: 0, earnIntervalDays: 7, max: 2 }} />)

      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()
    })
  })

  describe("HUD の札を止める", () => {
    it("止めている間に新しい日数が来ても前の日数と消えた明かりのまま出し、解いたら新しい日数と灯った明かりに替える", () => {
      const { rerender } = render(buildButton(4, false))

      act(() => streakHudHold.hold())
      rerender(buildButton(5, true))
      expect(screen.getByRole("button", { name: "連続学習 4 日。今日はまだ学習していません。救済はありません" })).toBeTruthy()
      expect(document.querySelector("[data-streak-hud-lamp]")?.className).toContain("bg-line-strong")

      act(() => streakHudHold.release())
      expect(screen.getByRole("button", { name: "連続学習 5 日。今日は学習済み。救済はありません" })).toBeTruthy()
      expect(document.querySelector("[data-streak-hud-lamp]")?.className).toContain("bg-primary")
    })

    it("灯り終えたことを覚えさせて解いたら、今日学習したかの表示が替わったときに、描かれた札で 1 回だけ知らせる", () => {
      const { rerender } = render(buildButton(4, false))
      const chip = screen.getByRole("button")
      chip.getClientRects = () => [{}] as unknown as DOMRectList
      act(() => streakHudHold.hold())
      rerender(buildButton(5, true))

      act(() => {
        streakHudHold.markLanded(onShownValueChange)
        streakHudHold.release()
      })
      rerender(buildButton(5, true))

      expect(onShownValueChange).toHaveBeenCalledTimes(1)
      expect(onShownValueChange).toHaveBeenCalledWith(chip)
    })

    it("救済の上限が 0 の押せない札も、描かれた札として覚え、外したら忘れる", () => {
      const { container, unmount } = render(<StreakIndicatorButton current={3} hasStudiedToday layout="side" rescues={{ available: 0, earnIntervalDays: 7, max: 0 }} />)
      const chip = container.firstElementChild as HTMLElement
      chip.getClientRects = () => [{}] as unknown as DOMRectList

      expect(streakHudHold.findShownChip()).toBe(chip)

      unmount()
      expect(streakHudHold.findShownChip()).toBeNull()
    })
  })

  describe("異常系", () => {
    it("救済の上限が 0 なら、印をボタンにしない", () => {
      render(<StreakIndicatorButton current={3} hasStudiedToday layout="side" rescues={{ available: 0, earnIntervalDays: 7, max: 0 }} />)

      expect(screen.queryByRole("button")).toBeNull()
      expect(screen.getByText("連続学習 3 日。今日は学習済み")).toBeTruthy()
    })
  })
})

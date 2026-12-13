import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { StreakIndicatorButton } from "@/components/features/navigation/StreakIndicatorButton"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

const BUTTON_NAME = "連続学習 0 日。今日はまだ学習していません。救済はありません"

/**
 * 連続 0 日で救済を持っていない（上限 2）印を、上のバーの置き方で描く
 */
const renderButton = () => render(<StreakIndicatorButton current={0} hasStudiedToday={false} layout="top" rescues={{ available: 0, earnIntervalDays: 7, max: 2 }} />)

describe("StreakIndicatorButton", () => {
  beforeEach(() => {
    pathname.current = "/"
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

  describe("異常系", () => {
    it("救済の上限が 0 なら、印をボタンにしない", () => {
      render(<StreakIndicatorButton current={3} hasStudiedToday layout="side" rescues={{ available: 0, earnIntervalDays: 7, max: 0 }} />)

      expect(screen.queryByRole("button")).toBeNull()
      expect(screen.getByText("連続学習 3 日。今日は学習済み")).toBeTruthy()
    })
  })
})

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { IconButton } from "@/components/ui/IconButton"

const PLAY_ICON = <svg aria-hidden viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>

describe("IconButton", () => {
  describe("正常系", () => {
    it("アイコンだけでも、ラベルを読み上げの名前とツールチップにする", () => {
      render(<IconButton label="全文を読み上げ">{PLAY_ICON}</IconButton>)

      const button = screen.getByRole("button", { name: "全文を読み上げ" })
      expect(button.getAttribute("title")).toBe("全文を読み上げ")
      expect(button.getAttribute("type")).toBe("button")
    })

    it("Tab でフォーカスが移り、Enter で押せる", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<IconButton label="全文を読み上げ" onClick={onClick}>{PLAY_ICON}</IconButton>)

      await user.tab()
      await user.keyboard("{Enter}")

      expect(screen.getByRole("button", { name: "全文を読み上げ" })).toBe(document.activeElement)
      expect(onClick).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("無効のときは押しても何も起きない", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<IconButton disabled label="全文を読み上げ" onClick={onClick}>{PLAY_ICON}</IconButton>)

      await user.click(screen.getByRole("button", { name: "全文を読み上げ" }))

      expect(onClick).not.toHaveBeenCalled()
    })
  })
})

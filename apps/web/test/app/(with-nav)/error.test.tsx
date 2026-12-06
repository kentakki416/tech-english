import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import WithNavError from "@/app/(with-nav)/error"

const renderWithNavError = () => {
  const reset = vi.fn()
  const retry = vi.fn()
  render(<WithNavError error={Object.assign(new Error("fetch failed"), { digest: "3227098399" })} reset={reset} unstable_retry={retry} />)
  return { reset, retry }
}

describe("WithNavError", () => {
  describe("正常系", () => {
    it("「もう一度読み込む」を押すと、reset ではなく unstable_retry を呼ぶ", async () => {
      const user = userEvent.setup()
      const { reset, retry } = renderWithNavError()

      await user.click(screen.getByRole("button", { name: "もう一度読み込む" }))

      expect(retry).toHaveBeenCalledTimes(1)
      expect(reset).not.toHaveBeenCalled()
    })

    it("ホームへのリンクを出さない", () => {
      renderWithNavError()

      expect(screen.getByRole("heading", { level: 1, name: "ページを読み込めませんでした" })).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
    })

    it("題名が固定のページ（ホームなど）でも、タブの題名を本文の見出しと同じ「ページを読み込めませんでした」にする", () => {
      document.title = "ホーム"

      renderWithNavError()

      expect(document.title).toBe("ページを読み込めませんでした")
    })
  })
})

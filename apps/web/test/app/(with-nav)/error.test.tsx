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
    it("「もう一度読み込む」を押すと、データを取り直す unstable_retry を呼ぶ", async () => {
      const user = userEvent.setup()
      const { reset, retry } = renderWithNavError()

      await user.click(screen.getByRole("button", { name: "もう一度読み込む" }))

      expect(retry).toHaveBeenCalledTimes(1)
      expect(reset).not.toHaveBeenCalled()
    })

    it("ナビからほかの画面へ移れるので「ホームへ戻る」を置かない（ホームでは押しても同じ URL で何も起きない）", () => {
      renderWithNavError()

      expect(screen.getByRole("heading", { level: 1, name: "ページを読み込めませんでした" })).toBeTruthy()
      expect(screen.queryByRole("link")).toBeNull()
    })
  })
})

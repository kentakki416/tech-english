import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import RootError from "@/app/error"

/**
 * ナビの外の画面のエラー（RootError）を digest 付きのエラーで描き、reset と unstable_retry のモックを返す
 */
const renderRootError = () => {
  const reset = vi.fn()
  const retry = vi.fn()
  render(<RootError error={Object.assign(new Error("fetch failed"), { digest: "3227098399" })} reset={reset} unstable_retry={retry} />)
  return { reset, retry }
}

describe("RootError", () => {
  describe("正常系", () => {
    it("「もう一度読み込む」を押すと、reset ではなく unstable_retry を呼ぶ", async () => {
      const user = userEvent.setup()
      const { reset, retry } = renderRootError()

      await user.click(screen.getByRole("button", { name: /読み込/ }))

      expect(retry).toHaveBeenCalledTimes(1)
      expect(reset).not.toHaveBeenCalled()
    })

    it("見出しと「もう一度読み込む」のボタンに加えて、ホームへのリンクを出す", () => {
      renderRootError()

      expect(screen.getByRole("heading", { level: 1, name: "ページを読み込めませんでした" })).toBeTruthy()
      expect(screen.getByRole("button", { name: "もう一度読み込む" })).toBeTruthy()
      expect(screen.getByRole("link", { name: "ホームへ戻る" }).getAttribute("href")).toBe("/")
    })

    it("サーバーのログと照らせるよう、エラーの ID を出す", () => {
      renderRootError()

      expect(screen.getByText("エラーID: 3227098399")).toBeTruthy()
    })
  })
})

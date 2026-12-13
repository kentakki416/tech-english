import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { LoadErrorScreen } from "@/components/ui/FallbackScreen"
import { forTesting } from "@/components/ui/load-retry-memory"

const { clearLastLoadRetry } = forTesting

describe("LoadErrorScreen", () => {
  beforeEach(() => {
    /**
     * 押した記録はモジュールの変数に残るので、テストごとにまだ押していない状態から始める
     */
    clearLastLoadRetry()
  })

  describe("正常系", () => {
    it("最初の失敗では、知らせの status を空のまま置き、説明は通信の失敗の文にする", () => {
      render(<LoadErrorScreen onRetry={vi.fn()} />)

      expect(screen.getByRole("status").textContent).toBe("")
      expect(screen.getByText(/^通信がうまくいかなかったか/)).toBeTruthy()
    })

    it("「もう一度読み込む」を押してまた失敗すると、続けて読み込めなかった回数と時刻を status で知らせ、説明を替え、ボタンにフォーカスを戻す", async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      const { unmount } = render(<LoadErrorScreen onRetry={onRetry} />)

      await user.click(screen.getByRole("button", { name: "もう一度読み込む" }))
      /**
       * 取り直しに失敗すると、エラーの画面は作り直される
       */
      unmount()
      render(<LoadErrorScreen onRetry={onRetry} />)

      expect(await screen.findByText("2 回続けて読み込めませんでした")).toBeTruthy()
      expect(onRetry).toHaveBeenCalledTimes(1)
      expect(screen.getByRole("status").textContent).toMatch(/^2 回続けて読み込めませんでした（\d{2}:\d{2}:\d{2}）$/)
      expect(screen.getByText(/^サーバーが混み合っているか/)).toBeTruthy()
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "もう一度読み込む" }))
    })
  })
})

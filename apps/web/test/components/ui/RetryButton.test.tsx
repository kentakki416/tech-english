import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Suspense, use, useState } from "react"

import { RetryButton } from "@/components/ui/RetryButton"

function PendingContent({ promise }: { promise: Promise<string> }) {
  return <p>{use(promise)}</p>
}

/**
 * Next.js の unstable_retry と同じく、押すと transition の中で取得の終わりを待つ更新を始める
 */
function RetryHarness({ onRetry, promise }: { onRetry: () => void, promise: Promise<string> }) {
  const [isRetried, setIsRetried] = useState(false)
  const retry = () => {
    onRetry()
    setIsRetried(true)
  }
  return (
    <>
      <RetryButton onRetry={retry} />
      {isRetried && <PendingContent promise={promise} />}
    </>
  )
}

describe("RetryButton", () => {
  describe("正常系", () => {
    it("取り直している間は待っている文言にし、押せなくして二重に取り直さない", async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      let finishLoading: ((value: string) => void) | undefined
      const promise = new Promise<string>((resolve) => { finishLoading = resolve })
      render(
        <Suspense fallback={null}>
          <RetryHarness promise={promise} onRetry={onRetry} />
        </Suspense>,
      )

      await user.click(screen.getByRole("button", { name: "もう一度読み込む" }))
      const pendingButton = await screen.findByRole("button", { name: "読み込んでいます…" })
      await user.click(pendingButton)

      expect(pendingButton.hasAttribute("disabled")).toBe(true)
      expect(pendingButton.getAttribute("aria-busy")).toBe("true")
      expect(onRetry).toHaveBeenCalledTimes(1)

      await act(async () => finishLoading?.("読み込みました"))
      expect(await screen.findByText("読み込みました")).toBeTruthy()
    })
  })
})

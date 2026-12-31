import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { StrictMode, useState } from "react"

import { Dialog } from "@/components/ui/Dialog"

/**
 * 「開く」で Dialog を開き、中の「閉じる」（開いたときにフォーカスを受ける）で閉じる。isOpenerRemovedWhileOpen なら、開いている間は「開く」を文書から外す
 */
function DialogHarness({ isOpenerRemovedWhileOpen = false }: { isOpenerRemovedWhileOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      {!(isOpenerRemovedWhileOpen && isOpen) && <button onClick={() => setIsOpen(true)} type="button">開く</button>}
      {isOpen && (
        <Dialog labelledBy="dialog-title">
          <h2 id="dialog-title">確認</h2>
          <button autoFocus onClick={() => setIsOpen(false)} type="button">閉じる</button>
        </Dialog>
      )}
    </>
  )
}

describe("Dialog", () => {
  describe("正常系", () => {
    it("閉じたら、開く前にフォーカスのあった要素へフォーカスを戻す", async () => {
      const user = userEvent.setup()
      render(<DialogHarness />)

      await user.click(screen.getByRole("button", { name: "開く" }))
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "閉じる" }))
      await user.click(screen.getByRole("button", { name: "閉じる" }))

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "開く" }))
    })

    it("StrictMode で effect をやり直しても、開いたときに中へ移ったフォーカスを開く前の要素へ戻さない", async () => {
      const user = userEvent.setup()
      render(<StrictMode><DialogHarness /></StrictMode>)

      await user.click(screen.getByRole("button", { name: "開く" }))

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "閉じる" }))
    })
  })

  describe("異常系", () => {
    it("開く前にフォーカスのあった要素が閉じるまでに文書から消えていたら、フォーカスを戻さない", async () => {
      const user = userEvent.setup()
      render(<DialogHarness isOpenerRemovedWhileOpen />)

      await user.click(screen.getByRole("button", { name: "開く" }))
      await user.click(screen.getByRole("button", { name: "閉じる" }))

      expect(document.activeElement).toBe(document.body)
    })
  })
})

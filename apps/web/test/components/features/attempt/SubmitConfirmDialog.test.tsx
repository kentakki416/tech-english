import { render, screen } from "@testing-library/react"

import { SubmitConfirmDialog } from "@/components/features/attempt/SubmitConfirmDialog"

/**
 * まだの設問が無い SubmitConfirmDialog の要素を、提出中か（isSubmitting）と失敗の理由（errorMessage）から作る
 */
const buildDialog = ({ errorMessage = null, isSubmitting }: { errorMessage?: string | null, isSubmitting: boolean }) => (
  <SubmitConfirmDialog errorMessage={errorMessage} isSubmitting={isSubmitting} unansweredCount={0} onCancel={vi.fn()} onSubmit={vi.fn()} />
)

describe("SubmitConfirmDialog", () => {
  describe("正常系", () => {
    it("開いたときに「提出する」にフォーカスを移す", () => {
      render(buildDialog({ isSubmitting: false }))

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "提出する" }))
    })
  })

  describe("異常系", () => {
    it("提出中のまま開いて提出に失敗したら、押せるようになった「提出する」にフォーカスを移す", () => {
      const { rerender } = render(buildDialog({ isSubmitting: true }))
      expect(document.activeElement).toBe(document.body)

      rerender(buildDialog({ errorMessage: "提出できませんでした", isSubmitting: false }))

      expect(document.activeElement).toBe(screen.getByRole("button", { name: "提出する" }))
    })
  })
})

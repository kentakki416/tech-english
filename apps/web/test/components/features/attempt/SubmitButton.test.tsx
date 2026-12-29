import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SubmitButton } from "@/components/features/attempt/SubmitButton"

describe("SubmitButton", () => {
  describe("正常系", () => {
    it("押すと onSubmit を呼ぶ", async () => {
      const onSubmit = vi.fn()
      render(<SubmitButton isNudged={false} isSubmitting={false} onSubmit={onSubmit} />)

      await userEvent.setup().click(screen.getByRole("button", { name: "提出する" }))

      expect(onSubmit).toHaveBeenCalledOnce()
    })
  })

  describe("異常系", () => {
    it("提出中は送信中の文言にして、押せなくする", () => {
      render(<SubmitButton isNudged isSubmitting onSubmit={vi.fn()} />)

      expect(screen.getByRole("button", { name: "提出しています…" }).hasAttribute("disabled")).toBe(true)
    })
  })
})

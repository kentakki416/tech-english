import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SubmitButton } from "@/components/ui/SubmitButton"

describe("SubmitButton", () => {
  describe("正常系", () => {
    it("送信中は送信中の文言にし、押せなくして二重に送らない", async () => {
      const user = userEvent.setup()
      let finishSubmit: (() => void) | undefined
      const action = vi.fn(async () => new Promise<void>((resolve) => { finishSubmit = resolve }))
      render(
        <form action={action}>
          <SubmitButton pendingLabel="保存しています…">目標を保存</SubmitButton>
        </form>,
      )

      await user.click(screen.getByRole("button", { name: "目標を保存" }))
      const pendingButton = await screen.findByRole("button", { name: "保存しています…" })
      await user.click(pendingButton)

      expect(pendingButton.hasAttribute("disabled")).toBe(true)
      expect(pendingButton.getAttribute("aria-busy")).toBe("true")
      expect(action).toHaveBeenCalledTimes(1)

      finishSubmit?.()
      expect(await screen.findByRole("button", { name: "目標を保存" })).toBeTruthy()
    })

    it("formAction を渡すと、form の action ではなくそちらを呼ぶ（1 つの form に送信のボタンを 2 つ置ける）", async () => {
      const user = userEvent.setup()
      const formAction = vi.fn()
      const saveAction = vi.fn()
      render(
        <form action={formAction}>
          <SubmitButton formAction={saveAction} name="intent" value="draft">下書きを保存</SubmitButton>
        </form>,
      )

      await user.click(screen.getByRole("button", { name: "下書きを保存" }))

      expect(formAction).not.toHaveBeenCalled()
      expect(saveAction).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("無効のときは押しても送信しない", async () => {
      const user = userEvent.setup()
      const action = vi.fn()
      render(
        <form action={action}>
          <SubmitButton disabled>目標を保存</SubmitButton>
        </form>,
      )

      await user.click(screen.getByRole("button", { name: "目標を保存" }))

      expect(action).not.toHaveBeenCalled()
    })
  })
})

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import { DeleteAccountForm } from "@/components/features/user/DeleteAccountForm"

/**
 * action が failure を返す削除のフォームを描き、確認の文字を入れて削除を押し、出た警告（alert）を返す
 */
const submitWithFailure = async (failure: "failed" | "unconfirmed") => {
  const user = userEvent.setup()
  render(<DeleteAccountForm action={async () => ({ failure })} />)
  await user.type(screen.getByRole("textbox"), DELETE_ACCOUNT_CONFIRMATION_TEXT)
  await user.click(screen.getByRole("button", { name: "アカウントを削除する" }))
  return screen.findByRole("alert")
}

describe("DeleteAccountForm", () => {
  describe("異常系", () => {
    it("削除できたか確かめられなかったときは、もう一度押せば完了の画面に進むことを伝える", async () => {
      const alert = await submitWithFailure("unconfirmed")

      expect(alert.textContent).toBe("削除できたか確かめられませんでした。もう一度押してください（削除が済んでいたときも、押すと完了の画面に進みます）")
    })

    it("api が失敗を返したときは、削除できなかったことを伝える", async () => {
      const alert = await submitWithFailure("failed")

      expect(alert.textContent).toBe("削除できませんでした。時間をおいてもう一度お試しください。")
    })
  })
})

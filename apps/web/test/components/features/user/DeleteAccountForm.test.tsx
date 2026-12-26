import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import type { DeleteAccountState } from "@/app/(with-nav)/settings/delete-account/actions"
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

/**
 * 結果を渡すまで返らない action で削除のフォームを描き、確認の文字を入れて削除のボタンを Enter で押し、送信中の状態にする。
 * action・削除のボタン・action に結果を渡す finishDeletion・user を返す
 */
const submitAndKeepPending = async () => {
  const finishDeletion = vi.fn<(state: DeleteAccountState) => void>()
  const action = vi.fn(async () => new Promise<DeleteAccountState>(resolve => finishDeletion.mockImplementation(resolve)))
  const user = userEvent.setup()
  render(<DeleteAccountForm action={action} />)
  await user.type(screen.getByRole("textbox"), DELETE_ACCOUNT_CONFIRMATION_TEXT)
  const deleteButton = screen.getByRole("button", { name: "アカウントを削除する" })
  act(() => deleteButton.focus())
  await user.keyboard("{Enter}")
  return { action, deleteButton, finishDeletion, user }
}

/**
 * 送信中に押せなくなったボタンからフォーカスが body に落ちる、ブラウザの動きを再現する。確認の入力欄にフォーカスを移してから外し、body に落ちたことを確かめる
 */
const dropFocusToBody = () => {
  const confirmationInput = screen.getByRole("textbox")
  /**
   * jsdom は押せなくなったボタンからフォーカスを外さず、押せないボタンの blur() も何もしないので、入力欄を経由する
   */
  act(() => confirmationInput.focus())
  act(() => confirmationInput.blur())
  expect(document.activeElement).toBe(document.body)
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

    it("削除できなかったら、押せなくなったボタンから外れたフォーカスを削除のボタンへ戻し、失敗の文をボタンの説明にして、Enter で押し直せる。押し直してまた同じ失敗をしても戻す", async () => {
      const { action, deleteButton, finishDeletion, user } = await submitAndKeepPending()
      dropFocusToBody()
      await act(async () => finishDeletion({ failure: "failed" }))

      expect((await screen.findByRole("alert")).textContent).toBe("削除できませんでした。時間をおいてもう一度お試しください。")
      expect(document.activeElement).toBe(screen.getByRole("button", { description: "削除できませんでした。時間をおいてもう一度お試しください。", name: "アカウントを削除する" }))

      await user.keyboard("{Enter}")

      expect(action).toHaveBeenCalledTimes(2)
      dropFocusToBody()
      await act(async () => finishDeletion({ failure: "failed" }))

      expect(document.activeElement).toBe(deleteButton)
    })

    it("削除の送信中にほかへ移したフォーカスは、削除できなかったときも奪わない", async () => {
      const { finishDeletion } = await submitAndKeepPending()
      const confirmationInput = screen.getByRole("textbox")
      act(() => confirmationInput.focus())
      await act(async () => finishDeletion({ failure: "unconfirmed" }))

      expect(await screen.findByRole("alert")).toBeTruthy()
      expect(document.activeElement).toBe(confirmationInput)
    })
  })
})

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import { deleteAccountAction } from "@/app/(with-nav)/settings/delete-account/actions"
import { ApiClientError } from "@/libs/api-client"

const { deleteUser, redirect } = vi.hoisted(() => ({ deleteUser: vi.fn(), redirect: vi.fn() }))

vi.mock("@/features/user/user.api", () => ({ userApi: { delete: deleteUser } }))
vi.mock("@/libs/auth", () => ({ clearAuthCookies: async () => undefined, getRefreshToken: async () => "refresh-1" }))
vi.mock("next/navigation", () => ({ redirect }))

/**
 * 確認の文言を正しく入れたフォームで、アカウントの削除の Server Action を呼ぶ
 */
const submitConfirmed = async () => {
  const formData = new FormData()
  formData.set("confirmation", DELETE_ACCOUNT_CONFIRMATION_TEXT)
  return deleteAccountAction({ failure: null }, formData)
}

describe("deleteAccountAction", () => {
  afterEach(() => {
    deleteUser.mockReset()
    redirect.mockReset()
  })

  describe("正常系", () => {
    it("削除が済んだ後に押し直しても（api は済んでいれば 204 を返す）、完了の画面へ進む", async () => {
      deleteUser.mockResolvedValue(undefined)

      await submitConfirmed()

      expect(redirect).toHaveBeenCalledWith("/settings/delete-account/done")
    })
  })

  describe("異常系", () => {
    it("削除の応答が上限までに届かなかったときは、削除できたか確かめられなかったことを返す（api では削除が済んでいることがある）", async () => {
      deleteUser.mockRejectedValue(new DOMException("API timeout: DELETE /api/user (15000ms)", "TimeoutError"))

      expect(await submitConfirmed()).toEqual({ failure: "unconfirmed" })
      expect(redirect).not.toHaveBeenCalled()
    })

    it("api が 4xx を返したときは、削除できなかったことを返す", async () => {
      deleteUser.mockRejectedValue(new ApiClientError(400))

      expect(await submitConfirmed()).toEqual({ failure: "failed" })
    })

    it("api が 5xx を返したときは、削除できたか確かめられなかったことを返す（行を消した後の失敗のことがある）", async () => {
      deleteUser.mockRejectedValue(new ApiClientError(500))

      expect(await submitConfirmed()).toEqual({ failure: "unconfirmed" })
    })
  })
})

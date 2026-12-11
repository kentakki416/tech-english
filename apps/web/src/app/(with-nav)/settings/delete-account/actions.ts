"use server"

import { redirect } from "next/navigation"

import { DELETE_ACCOUNT_CONFIRMATION_TEXT } from "@repo/api-schema"

import { userApi } from "@/features/user/user.api"
import { ApiClientError } from "@/libs/api-client"
import { clearAuthCookies, getRefreshToken } from "@/libs/auth"

/**
 * unconfirmed は api で削除が済んだか分からないとき（応答が届かない・api の 5xx）。5xx は `users` テーブルの行を消した後の失敗のことがある
 */
export type DeleteAccountState = { failure: "failed" | "unconfirmed" | null }

/**
 * 確認の文言が合えば、自分のアカウントを api で削除し（この端末の refresh token もその場で失効させる）、この端末の cookie を消して、
 * ログアウト状態で開ける完了画面へ移す。文言が違うとき・api が 4xx のときは failed、削除が済んだか分からないとき（応答が届かない・5xx）は unconfirmed を返す
 */
export const deleteAccountAction = async (
  _prevState: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> => {
  const confirmation = formData.get("confirmation")
  if (typeof confirmation !== "string" || confirmation.trim() !== DELETE_ACCOUNT_CONFIRMATION_TEXT) {
    return { failure: "failed" }
  }

  try {
    /**
     * この端末の refresh token も渡し、api 側でその場で失効させる
     */
    const refreshToken = await getRefreshToken()
    await userApi.delete({ confirmation: DELETE_ACCOUNT_CONFIRMATION_TEXT, refresh_token: refreshToken ?? undefined })
  } catch (error) {
    return { failure: error instanceof ApiClientError && error.status < 500 ? "failed" : "unconfirmed" }
  }

  await clearAuthCookies()
  /**
   * 完了を同じページ（useActionState の戻り値）で出さずに別のパスへ redirect するのは、cookie を変えた Server Action の後は
   * 現在のページ（ユーザーを取得するナビを含む）がサーバーで描画し直され、削除済みのユーザーで失敗するため。
   * redirect は例外で遷移するので try の外に置く
   */
  redirect("/settings/delete-account/done")
}

import "server-only"

import { type DeleteUserRequest, type UpdateUserResponse, updateUserResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

/**
 * 認証中ユーザー（自分自身）の更新・削除の API 通信層。取得は `get-user.ts`（React の cache で包む）
 */
export const userApi = {
  /**
   * 自分のアカウントを、確認の文言（input）を付けて api で削除する。確認の文言が違えば api が 400 を返し、ApiClientError を投げる
   */
  delete: async (input: DeleteUserRequest): Promise<void> => {
    await apiClient.delete("/api/user", input)
  },

  /**
   * 自分のタイムゾーン（`users` テーブルの `timezone` カラム）を変え、更新後の利用者を返す。記録済みの学習日は動かない。
   * 不正な名前は api が 400 を返し、ApiClientError を投げる
   */
  updateTimezone: async (timezone: string): Promise<UpdateUserResponse> => {
    const raw = await apiClient.patch<unknown>("/api/user", { timezone })
    return updateUserResponseSchema.parse(raw)
  },
}

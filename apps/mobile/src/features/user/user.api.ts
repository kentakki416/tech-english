import {
  type DeleteUserRequest,
  type GetUserResponse,
  getUserResponseSchema,
  type UpdateUserRequest,
  type UpdateUserResponse,
  updateUserResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

/**
 * アカウント削除の打ち切り（study-reminder の取得・保存と同じ 15 秒）。axios の既定（0）と Android の通信の既定は無制限で、
 * 応答が無いと削除中の表示のまま終わらないため（timeout は通信エラーと同じく、何も消さずに再試行できる状態に戻る）
 */
const DELETE_TIMEOUT_MS = 15_000

export const userApi = {
  /**
   * 自分のアカウントを削除する。成功は 204（ボディなし）。確認の文言が違えば API が 400 を返す。応答が 15 秒無ければ打ち切る
   */
  delete: async (body: DeleteUserRequest): Promise<void> => {
    await apiClient.delete("/api/user", { data: body, timeout: DELETE_TIMEOUT_MS })
  },

  /**
   * 自分のユーザーの情報（名前・アバター・メールアドレス・タイムゾーンなど）を取得する
   */
  get: async (): Promise<GetUserResponse> => {
    const result = await apiClient.get("/api/user")
    return getUserResponseSchema.parse(result.data)
  },

  /**
   * 自分のタイムゾーンを変え、変えた後のユーザーの情報を返す。記録済みの学習日は動かない（API は `users` テーブルの `timezone` カラムだけを変える）。
   * 不正な名前は API が 400 を返す
   */
  updateTimezone: async (timezone: string): Promise<UpdateUserResponse> => {
    const body: UpdateUserRequest = { timezone }
    const result = await apiClient.patch("/api/user", body)
    return updateUserResponseSchema.parse(result.data)
  },
}

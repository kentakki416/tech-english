import {
  type GetUserReminderResponse,
  getUserReminderResponseSchema,
  type UpdateUserReminderRequest,
  type UpdateUserReminderResponse,
  updateUserReminderResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const studyReminderApi = {
  /**
   * 学習のリマインダーの設定（オン・オフ・曜日・時刻）を取得する。未保存なら既定値（オフ・毎日・21:00）を返す
   */
  get: async (): Promise<GetUserReminderResponse> => {
    const result = await apiClient.get("/api/user/reminder")
    return getUserReminderResponseSchema.parse(result.data)
  },

  /**
   * 学習のリマインダーの設定を保存し、保存した設定を返す。3 項目とも送る（オフにするときも曜日と時刻を保持する）
   */
  put: async (body: UpdateUserReminderRequest): Promise<UpdateUserReminderResponse> => {
    const result = await apiClient.put("/api/user/reminder", body)
    return updateUserReminderResponseSchema.parse(result.data)
  },
}

import { type GetUserPlanResponse, getUserPlanResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const planApi = {
  /**
   * 自分のプランと、そのプランでできること（読み上げの速度の変更など）・上限を取得する
   */
  get: async (): Promise<GetUserPlanResponse> => {
    const result = await apiClient.get("/api/user/plan")
    return getUserPlanResponseSchema.parse(result.data)
  },
}

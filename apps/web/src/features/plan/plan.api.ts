import "server-only"

import { type GetUserPlanResponse, getUserPlanResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const planApi = {
  /**
   * 自分の今のプラン・その終わりの日時・できることと、すべてのプランのできることを api から取得する
   */
  get: async (): Promise<GetUserPlanResponse> => {
    const raw = await apiClient.get<unknown>("/api/user/plan")
    return getUserPlanResponseSchema.parse(raw)
  },
}

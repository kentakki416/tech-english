import {
  type GetUserAttemptsResponse,
  getUserAttemptsResponseSchema,
  type GetUserCalendarResponse,
  getUserCalendarResponseSchema,
  type GetUserGoalResponse,
  getUserGoalResponseSchema,
  type GetUserStatsResponse,
  getUserStatsResponseSchema,
  type UpdateUserGoalRequest,
  type UpdateUserGoalResponse,
  updateUserGoalResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"
import { buildQueryString } from "@/libs/query-string"

/**
 * パスに、値が undefined でない項目をクエリとして付けた文字列を返す（クエリが空なら `?` を付けない）
 */
const buildPathWithQuery = (path: string, query: Record<string, number | string | undefined>): string => {
  const params: Record<string, string> = {}
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params[key] = String(value)
  }
  const queryString = buildQueryString(params)
  return queryString ? `${path}?${queryString}` : path
}

export const learningRecordApi = {
  /**
   * 自分が提出した挑戦の一覧を、新しい順に 20 件ずつ取得する。cursor で続きを取り、date を渡すとその日の挑戦だけを返す
   */
  getAttempts: async (query: { cursor?: number, date?: string } = {}): Promise<GetUserAttemptsResponse> => {
    const result = await apiClient.get(buildPathWithQuery("/api/user/attempts", query))
    return getUserAttemptsResponseSchema.parse(result.data)
  },

  /**
   * 学習カレンダーの日ごとの記録（挑戦の数・正解の数・カードの数など）を from 〜 to の範囲で取得する。
   * 範囲を省略すると年表示（直近 53 週）の範囲を api が決める
   */
  getCalendar: async (range?: { from: string, to: string }): Promise<GetUserCalendarResponse> => {
    const result = await apiClient.get(buildPathWithQuery("/api/user/calendar", range ?? {}))
    return getUserCalendarResponseSchema.parse(result.data)
  },

  /**
   * 自分の学習の目標（目標の文・目標日・学習の予定）を取得する。未設定なら goal は null
   */
  getGoal: async (): Promise<GetUserGoalResponse> => {
    const result = await apiClient.get("/api/user/goal")
    return getUserGoalResponseSchema.parse(result.data)
  },

  /**
   * マイページの統計（目標の進み具合・正答率・直近の挑戦・連続学習日数など）を取得する
   */
  getStats: async (): Promise<GetUserStatsResponse> => {
    const result = await apiClient.get("/api/user/stats")
    return getUserStatsResponseSchema.parse(result.data)
  },

  /**
   * 学習の目標を保存し、保存した目標を返す。すべての項目を送る（空にする項目は null。部分更新はしない）
   */
  saveGoal: async (input: UpdateUserGoalRequest): Promise<UpdateUserGoalResponse> => {
    const result = await apiClient.put("/api/user/goal", input)
    return updateUserGoalResponseSchema.parse(result.data)
  },
}

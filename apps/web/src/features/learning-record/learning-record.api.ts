import "server-only"

import {
  type GetUserAnalyticsResponse,
  getUserAnalyticsResponseSchema,
  type GetUserCalendarResponse,
  getUserCalendarResponseSchema,
  type GetUserGoalResponse,
  getUserGoalResponseSchema,
  type GetUserHistoryResponse,
  getUserHistoryResponseSchema,
  type GetUserProgressResponse,
  getUserProgressResponseSchema,
  type GetUserStatsResponse,
  getUserStatsResponseSchema,
  type UpdateUserGoalRequest,
  type UpdateUserGoalResponse,
  updateUserGoalResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

/**
 * 値が undefined の項目を除いてクエリ文字列にする
 */
const buildSearchParams = (query: Record<string, number | string | undefined>): URLSearchParams => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return params
}

export const learningRecordApi = {
  /**
   * 自分の詳しい分析（技術タグ別の正答率・直近 12 週の読む速さ・間違えたままの設問）を api から取得する。詳しい分析を見られないプランなら、api が決めた見本を返す
   */
  getAnalytics: async (): Promise<GetUserAnalyticsResponse> => {
    const raw = await apiClient.get<unknown>("/api/user/analytics")
    return getUserAnalyticsResponseSchema.parse(raw)
  },
  /**
   * 自分の学習カレンダー（日ごとの学習の量）を、from〜to の範囲で api から取得する。範囲を省略すると年表示（直近 53 週）の範囲を api が決める
   */
  getCalendar: async (range?: { from: string, to: string }): Promise<GetUserCalendarResponse> => {
    const raw = await apiClient.get<unknown>(`/api/user/calendar?${buildSearchParams(range ?? {})}`)
    return getUserCalendarResponseSchema.parse(raw)
  },
  /**
   * 自分の目標を api から取得する。未設定なら goal は null
   */
  getGoal: async (): Promise<GetUserGoalResponse> => {
    const raw = await apiClient.get<unknown>("/api/user/goal")
    return getUserGoalResponseSchema.parse(raw)
  },
  /**
   * 自分の学習履歴（読解・文法・単語帳）を、学習した日の新しい順に 10 日ずつ api から取得する。before でその日より前の続きを、date でその日だけを取る
   */
  getHistory: async (query: { before?: string, date?: string } = {}): Promise<GetUserHistoryResponse> => {
    const raw = await apiClient.get<unknown>(`/api/user/history?${buildSearchParams(query)}`)
    return getUserHistoryResponseSchema.parse(raw)
  },
  /**
   * 自分の直近 12 週の XP・4 機能の到達度・学習パスの見通しを api から取得する
   */
  getProgress: async (): Promise<GetUserProgressResponse> => {
    const raw = await apiClient.get<unknown>("/api/user/progress")
    return getUserProgressResponseSchema.parse(raw)
  },
  /**
   * 自分の学習の統計（目標・XP の累計など。数えるのは提出した挑戦だけ）を api から取得する
   */
  getStats: async (): Promise<GetUserStatsResponse> => {
    const raw = await apiClient.get<unknown>("/api/user/stats")
    return getUserStatsResponseSchema.parse(raw)
  },
  /**
   * 自分の目標を input の値に置き換えて保存し、保存後の目標を返す。すべての項目を送り（空にする項目は null）、部分更新はしない
   */
  saveGoal: async (input: UpdateUserGoalRequest): Promise<UpdateUserGoalResponse> => {
    const raw = await apiClient.put<unknown>("/api/user/goal", input)
    return updateUserGoalResponseSchema.parse(raw)
  },
}

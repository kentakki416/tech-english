import "server-only"

import { unstable_rethrow } from "next/navigation"

import {
  type AdminStatsPeriod,
  type GetAdminPassageStatsListResponse,
  getAdminPassageStatsListResponseSchema,
  type GetAdminPassageStatsResponse,
  getAdminPassageStatsResponseSchema,
  type GetAdminStatsOverviewResponse,
  getAdminStatsOverviewResponseSchema,
} from "@repo/api-schema"

import type { DashboardQuery } from "@/features/stats/stats.params"
import { apiClient, ApiClientError } from "@/libs/api-client"

const BASE_PATH = "/api/admin/stats"

export const statsApi = {
  /**
   * ダッシュボードの全体の利用状況（期間の数字と推移）を、period の期間で取得する
   */
  getOverview: async (period: AdminStatsPeriod): Promise<GetAdminStatsOverviewResponse> => {
    const raw = await apiClient.get<unknown>(`${BASE_PATH}/overview?period=${period}`)
    return getAdminStatsOverviewResponseSchema.parse(raw)
  },

  /**
   * 問題の分析（問題の成績と、設問ごとの正答率・選択肢ごとの選ばれた割合）を、period の期間で取得する。問題が無ければ（404）null
   */
  getPassage: async (id: number, period: AdminStatsPeriod): Promise<GetAdminPassageStatsResponse | null> => {
    try {
      const raw = await apiClient.get<unknown>(`${BASE_PATH}/passage/${id}?period=${period}`)
      return getAdminPassageStatsResponseSchema.parse(raw)
    } catch (error) {
      unstable_rethrow(error)
      if (error instanceof ApiClientError && error.status === 404) return null
      throw error
    }
  },

  /**
   * ダッシュボードの問題ごとの成績を、query の期間・並べ替え・絞り込みで 1 ページ取得する（件数は API の既定値）
   */
  getPassageList: async (query: DashboardQuery): Promise<GetAdminPassageStatsListResponse> => {
    const params = new URLSearchParams({ order: query.order, page: String(query.page), period: query.period, sort: query.sort })
    if (query.q) params.set("q", query.q)
    const raw = await apiClient.get<unknown>(`${BASE_PATH}/passage?${params.toString()}`)
    return getAdminPassageStatsListResponseSchema.parse(raw)
  },
}

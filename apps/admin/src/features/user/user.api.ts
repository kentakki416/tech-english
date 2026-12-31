import "server-only"

import { unstable_rethrow } from "next/navigation"

import {
  type GetAdminUserAttemptsResponse,
  getAdminUserAttemptsResponseSchema,
  type GetAdminUserCalendarResponse,
  getAdminUserCalendarResponseSchema,
  type GetAdminUserListResponse,
  getAdminUserListResponseSchema,
  type GetAdminUserResponse,
  getAdminUserResponseSchema,
} from "@repo/api-schema"

import type { UserListQuery } from "@/features/user/user.params"
import { apiClient, ApiClientError } from "@/libs/api-client"

const BASE_PATH = "/api/admin/user"

/**
 * 学習履歴を 1 回に読む件数
 */
export const USER_ATTEMPTS_PAGE_SIZE = 10

/**
 * api の path に GET を送り、応答を parse で検証して返す。404（ユーザーが居ない・退会した）なら null を返す
 */
const fetchOrNullOnNotFound = async <T>(path: string, parse: (raw: unknown) => T): Promise<T | null> => {
  try {
    return parse(await apiClient.get<unknown>(path))
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiClientError && error.status === 404) return null
    throw error
  }
}

export const userApi = {
  /**
   * ユーザーの学習履歴を新しい順に limit 件返す（cursor を渡せばその続きから）。ユーザーが居なければ null
   */
  getAttempts: async (id: number, query: { cursor?: number, limit: number }): Promise<GetAdminUserAttemptsResponse | null> => {
    const params = new URLSearchParams({ limit: String(query.limit) })
    if (query.cursor !== undefined) params.set("cursor", String(query.cursor))
    return fetchOrNullOnNotFound(`${BASE_PATH}/${id}/attempts?${params.toString()}`, raw => getAdminUserAttemptsResponseSchema.parse(raw))
  },

  /**
   * ユーザーの学習カレンダーを、期間を指定せずに API の既定の期間で返す。ユーザーが居なければ null
   */
  getCalendar: async (id: number): Promise<GetAdminUserCalendarResponse | null> =>
    fetchOrNullOnNotFound(`${BASE_PATH}/${id}/calendar`, raw => getAdminUserCalendarResponseSchema.parse(raw)),

  /**
   * ユーザーの詳細（基本の情報・プランと購読・学習のまとめ・単語帳の数）を返す。ユーザーが居なければ null
   */
  getDetail: async (id: number): Promise<GetAdminUserResponse | null> =>
    fetchOrNullOnNotFound(`${BASE_PATH}/${id}`, raw => getAdminUserResponseSchema.parse(raw)),

  /**
   * ユーザー一覧の 1 ページを、query の並べ替え・絞り込みで返す。件数は API の既定値
   */
  getList: async (query: UserListQuery): Promise<GetAdminUserListResponse> => {
    const params = new URLSearchParams({ order: query.order, page: String(query.page), sort: query.sort })
    if (query.q) params.set("q", query.q)
    const raw = await apiClient.get<unknown>(`${BASE_PATH}?${params.toString()}`)
    return getAdminUserListResponseSchema.parse(raw)
  },
}

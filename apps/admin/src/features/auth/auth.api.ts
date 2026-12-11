import "server-only"

import type { AdminAuthLogoutRequest } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const authApi = {
  /**
   * api の /api/admin/auth/logout に refresh token を送り、無効にする
   */
  logout: async (refreshToken: string): Promise<void> => {
    const body: AdminAuthLogoutRequest = { refresh_token: refreshToken }
    await apiClient.post("/api/admin/auth/logout", body)
  },
}

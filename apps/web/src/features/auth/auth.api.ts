import "server-only"

import type { AuthLogoutRequest } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const authApi = {
  /**
   * refresh token を api に送ってログアウトし、その refresh token を使えなくする
   */
  logout: async (refreshToken: string): Promise<void> => {
    const body: AuthLogoutRequest = { refresh_token: refreshToken }
    await apiClient.post("/api/auth/logout", body)
  },
}

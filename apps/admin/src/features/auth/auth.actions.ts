"use server"

import "server-only"

import { redirect } from "next/navigation"

import { ApiClientError } from "@/libs/api-client"
import { clearAuthCookies, getRefreshToken } from "@/libs/auth"
import { getErrorName } from "@/libs/error-name"

import { authApi } from "./auth.api"

/**
 * api で refresh token を無効にしてから cookie を消し、サインイン画面に送る。api が失敗しても cookie は消す
 */
export const logoutAction = async () => {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    try {
      await authApi.logout(refreshToken)
    } catch (error) {
      // 手元のセッションは必ず終えるので、apiClient の 401 の redirect も unstable_rethrow せずに握りつぶし、この後で cookie を消す
      console.error("Admin logout failed", {
        error: getErrorName(error),
        status: error instanceof ApiClientError ? error.status : undefined,
      })
    }
  }
  await clearAuthCookies()
  redirect("/signin")
}

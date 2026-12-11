"use server"

import { redirect } from "next/navigation"

import { clearAuthCookies, getRefreshToken } from "@/libs/auth"

import { authApi } from "./auth.api"

/**
 * ログアウトする。cookie の refresh token を api で使えなくし（api が失敗しても続ける）、access token と refresh token の cookie を消してログイン画面へ移す
 */
export const logoutAction = async () => {
  const refreshToken = await getRefreshToken()
  if (refreshToken) {
    try {
      await authApi.logout(refreshToken)
    } catch {
      /**
       * API 失敗時も Cookie はクリアする
       */
    }
  }
  await clearAuthCookies()
  redirect("/sign-in")
}

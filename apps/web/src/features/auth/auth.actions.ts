"use server"

import { randomBytes } from "node:crypto"

import { redirect } from "next/navigation"

import { clearAuthCookies, getRefreshToken, saveOAuthSession } from "@/libs/auth"
import { buildGitHubAuthorizeUrl, buildGitHubCallbackUrl, createPkcePair } from "@/libs/github-oauth"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"

import { authApi } from "./auth.api"

const TIMEZONE_MAX_LENGTH = 64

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

/**
 * GitHub のログインを始める。state と PKCE の組を作って、端末のタイムゾーン（フォームの値。64 文字まで）とログインの後に戻るパス（フォームの redirect。同じオリジンのパスだけ）と一緒に cookie に保存し、
 * GitHub の認可画面へ移す
 */
export const startGitHubOAuthAction = async (formData: FormData) => {
  const timezone = formData.get("timezone")
  const state = randomBytes(16).toString("hex")
  const { codeChallenge, codeVerifier } = createPkcePair()
  await saveOAuthSession({
    codeVerifier,
    redirectPath: resolveSafeRedirectPath(formData.get(REDIRECT_PARAM)),
    state,
    /**
     * タイムゾーンの妥当性は api が検証する（通らなければ既定値で作られる）
     */
    timezone: typeof timezone === "string" && timezone.length > 0 && timezone.length <= TIMEZONE_MAX_LENGTH ? timezone : null,
  })
  redirect(buildGitHubAuthorizeUrl({ codeChallenge, redirectUri: buildGitHubCallbackUrl(), state }))
}

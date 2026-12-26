import { NextRequest, NextResponse } from "next/server"

import { type AuthGitHubRequest, authGitHubResponseSchema } from "@repo/api-schema"

import { fetchApiJsonWithTimeout } from "@/libs/api-client"
import { setAuthCookies, takeOAuthSession } from "@/libs/auth"
import { buildGitHubCallbackUrl } from "@/libs/github-oauth"
import { resolveSafeRedirectPath } from "@/libs/sign-in-redirect"
import { buildWebClientIpHeaders } from "@/libs/web-client-ip"

/**
 * web のログインで GitHub から戻ったときに、cookie に保存した state と照合して code と code_verifier を api に渡し、
 * 返ってきた access token と refresh token を cookie に保存して、ログインの前に保存した戻るパス（無ければホーム）へ移す。初めてのユーザーは、戻るパスを redirect のクエリに付けて初回の設定へ移す。
 * 拒否・パラメータ不足・state の不一致・api の失敗は、理由をクエリに付けてログイン画面へ移す
 */
export const GET = async (req: NextRequest) => {
  const code = req.nextUrl.searchParams.get("code")
  const state = req.nextUrl.searchParams.get("state")
  const errorParam = req.nextUrl.searchParams.get("error")

  if (errorParam) {
    return NextResponse.redirect(new URL("/sign-in?error=oauth_denied", req.url))
  }

  if (!code || !state) {
    return NextResponse.redirect(new URL("/sign-in?error=invalid_request", req.url))
  }

  const oauthSession = await takeOAuthSession()
  if (!oauthSession.state || oauthSession.state !== state || !oauthSession.codeVerifier) {
    return NextResponse.redirect(new URL("/sign-in?error=state_mismatch", req.url))
  }

  const body: AuthGitHubRequest = {
    code,
    code_verifier: oauthSession.codeVerifier,
    redirect_uri: buildGitHubCallbackUrl(),
    timezone: oauthSession.timezone,
  }
  const responseBody: unknown = await fetchApiJsonWithTimeout("/api/auth/github", {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", ...(await buildWebClientIpHeaders()) },
    method: "POST",
  }).catch(() => null)

  if (responseBody === null) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_failed", req.url))
  }

  const tokens = authGitHubResponseSchema.parse(responseBody)
  await setAuthCookies(tokens.access_token, tokens.refresh_token)

  const redirectPath = resolveSafeRedirectPath(oauthSession.redirectPath)
  if (tokens.is_new_user) {
    return NextResponse.redirect(new URL(redirectPath === null ? "/welcome" : `/welcome?redirect=${encodeURIComponent(redirectPath)}`, req.url))
  }
  return NextResponse.redirect(new URL(redirectPath ?? "/", req.url))
}

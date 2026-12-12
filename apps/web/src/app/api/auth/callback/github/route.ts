import { NextRequest, NextResponse } from "next/server"

import { type AuthGitHubRequest, authGitHubResponseSchema } from "@repo/api-schema"

import { fetchApiJsonWithTimeout } from "@/libs/api-client"
import { setAuthCookies, takeOAuthSession } from "@/libs/auth"
import { buildGitHubCallbackUrl } from "@/libs/github-oauth"

/**
 * web のログインで GitHub から戻ったときに、cookie に保存した state と照合して code と code_verifier を api に渡し、
 * 返ってきた access token と refresh token を cookie に保存してホーム（初めてのユーザーは初回の設定）へ移す。拒否・パラメータ不足・state の不一致・api の失敗は、理由をクエリに付けてログイン画面へ移す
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
    headers: { "Content-Type": "application/json" },
    method: "POST",
  }).catch(() => null)

  if (responseBody === null) {
    return NextResponse.redirect(new URL("/sign-in?error=auth_failed", req.url))
  }

  const tokens = authGitHubResponseSchema.parse(responseBody)
  await setAuthCookies(tokens.access_token, tokens.refresh_token)

  return NextResponse.redirect(new URL(tokens.is_new_user ? "/welcome" : "/", req.url))
}

import { NextRequest, NextResponse } from "next/server"

import { type AuthGitHubRequest, authGitHubResponseSchema } from "@repo/api-schema"

import { buildSignInErrorUrl } from "@/features/auth/sign-in-errors"
import { fetchApiJsonWithTimeout } from "@/libs/api-client"
import { setAuthCookies, takeOAuthSession } from "@/libs/auth"
import { buildGitHubCallbackUrl } from "@/libs/github-oauth"
import { REDIRECT_PARAM, resolveSafeRedirectPath } from "@/libs/sign-in-redirect"
import { buildWebClientIpHeaders } from "@/libs/web-client-ip"

/**
 * web のログインで GitHub から戻ったときに、cookie に保存した state と照合して code と code_verifier を api に渡し、
 * 返ってきた access token と refresh token を cookie に保存して、ログインの前に保存した戻るパス（無ければホーム）へ移す。初めてのユーザーは、戻るパスを redirect のクエリに付けて初回の設定へ移す。
 * 拒否・パラメータ不足・state の不一致・api の失敗は、理由と戻るパスをクエリに付けてログイン画面へ移す
 */
export const GET = async (req: NextRequest) => {
  const code = req.nextUrl.searchParams.get("code")
  const state = req.nextUrl.searchParams.get("state")
  const errorParam = req.nextUrl.searchParams.get("error")

  // 失敗してもログインし直した後に元の画面へ戻れるよう、どの失敗よりも先に戻るパスを読む
  const oauthSession = await takeOAuthSession()
  const redirectPath = resolveSafeRedirectPath(oauthSession.redirectPath)

  if (errorParam) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "oauth_denied", redirectPath))
  }

  if (!code || !state) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "invalid_request", redirectPath))
  }

  if (!oauthSession.state || oauthSession.state !== state || !oauthSession.codeVerifier) {
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "state_mismatch", redirectPath))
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
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "auth_failed", redirectPath))
  }

  const parsedTokens = authGitHubResponseSchema.safeParse(responseBody)
  if (!parsedTokens.success) {
    // api は 200 を返していて api 側に記録が残らないので、ここで出す。token を含みうる応答の中身は出さない
    console.error("Web GitHub sign-in failed", { error: parsedTokens.error.name })
    return NextResponse.redirect(buildSignInErrorUrl(req.url, "auth_failed", redirectPath))
  }
  const tokens = parsedTokens.data
  await setAuthCookies(tokens.access_token, tokens.refresh_token)

  if (tokens.is_new_user) {
    return NextResponse.redirect(new URL(redirectPath === null ? "/welcome" : `/welcome?${REDIRECT_PARAM}=${encodeURIComponent(redirectPath)}`, req.url))
  }
  return NextResponse.redirect(new URL(redirectPath ?? "/", req.url))
}
